import fs from 'fs/promises';
import path from 'path';
import { INITIAL_DATABASE } from './seed';
import {
  computeServerOrderQuote,
  getRazorpayConfig,
  verifyBuiltinGatewayPayment,
  verifyQuoteBindingToken,
  verifyRazorpayPaymentSignature,
} from './razorpay';
import { sanitizeText } from './security';
import {
  Coupon,
  Customer,
  DeliveryAddress,
  FulfillmentStatus,
  HelpdeskTicket,
  HelpdeskTicketStatus,
  KalaDatabase,
  Order,
  PaymentMode,
  PaymentStatus,
  Product,
  ReturnExchangeRequest,
  SizeCode,
  SizeVariant,
  StoreSettings,
} from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'kala-db.json');

let writeChain: Promise<unknown> = Promise.resolve();

async function ensureDbFile(): Promise<void> {
  try {
    await fs.access(DB_PATH);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(INITIAL_DATABASE, null, 2), 'utf8');
  }
}

export async function getDb(): Promise<KalaDatabase> {
  await ensureDbFile();
  const raw = await fs.readFile(DB_PATH, 'utf8');
  return JSON.parse(raw) as KalaDatabase;
}

export function mutateDb<T>(mutator: (db: KalaDatabase) => T | Promise<T>): Promise<T> {
  const next = writeChain.then(async () => {
    const db = await getDb();
    const result = await mutator(db);
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpPath = `${DB_PATH}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmpPath, DB_PATH);
    return result;
  });
  writeChain = next.catch(() => undefined);
  return next;
}

export async function updateSettings(nextSettings: StoreSettings): Promise<StoreSettings> {
  return mutateDb((db) => {
    db.settings = nextSettings;
    return db.settings;
  });
}

export async function upsertProduct(product: Product): Promise<Product> {
  return mutateDb((db) => {
    const idx = db.products.findIndex((p) => p.id === product.id);
    if (idx >= 0) {
      db.products[idx] = product;
    } else {
      db.products.unshift(product);
    }
    return product;
  });
}

export async function deleteProduct(productId: string): Promise<boolean> {
  return mutateDb((db) => {
    const prevLen = db.products.length;
    db.products = db.products.filter((p) => p.id !== productId);
    return db.products.length < prevLen;
  });
}

export async function updateProductSizes(
  productId: string,
  sizes: SizeVariant[]
): Promise<Product | null> {
  return mutateDb((db) => {
    const product = db.products.find((p) => p.id === productId);
    if (!product) return null;
    product.sizes = sizes.map((s) => ({
      size: s.size,
      sku: sanitizeText(s.sku, 64),
      stock: Math.max(0, Math.min(100000, Math.floor(Number(s.stock) || 0))),
    }));
    return product;
  });
}

export interface RazorpayVerificationPayload {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  quoteToken: string;
}

export interface CreateOrderInput {
  items: Array<{
    productId: string;
    size: SizeCode;
    quantity: number;
    colorName?: string;
  }>;
  address: DeliveryAddress;
  paymentMode: PaymentMode;
  customerNote?: string;
  couponCode?: string;
  razorpay?: RazorpayVerificationPayload;
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  return mutateDb((db) => {
    const quote = computeServerOrderQuote(
      db,
      input.items,
      input.paymentMode,
      input.couponCode
    );

    let paymentReferenceId = 'COD';
    let paymentStatus: PaymentStatus = 'COD Pending';

    // Strict cryptographic verification for online payments (UPI / Card / Netbanking)
    if (
      input.paymentMode === 'UPI' ||
      input.paymentMode === 'Card' ||
      input.paymentMode === 'Netbanking / Other'
    ) {
      const rzpConfig = getRazorpayConfig(
        db.settings.shippingAndPayments.razorpayKeyIdPlaceholder
      );
      if (!input.razorpay) {
        throw new Error('Missing payment gateway verification signature.');
      }

      const {
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        quoteToken,
      } = input.razorpay;

      // 1. Prevent replay attacks using an already-recorded payment ID
      const alreadyUsed = db.orders.some(
        (o) => o.paymentReferenceId === razorpayPaymentId
      );
      if (alreadyUsed) {
        throw new Error('This payment transaction has already been processed.');
      }

      // 2. Verify HMAC-SHA256 signature (Razorpay live secret OR built-in gateway secret)
      const sigOk = rzpConfig.isConfigured
        ? verifyRazorpayPaymentSignature({
            razorpayOrderId,
            razorpayPaymentId,
            razorpaySignature,
            keySecret: rzpConfig.keySecret,
          })
        : verifyBuiltinGatewayPayment({
            razorpayOrderId,
            razorpayPaymentId,
            razorpaySignature,
          });
      if (!sigOk) {
        throw new Error('Payment signature verification failed.');
      }

      // 3. Verify quote binding so paid order_id matches exact items & total amount
      const quoteOk = verifyQuoteBindingToken(quoteToken, {
        razorpayOrderId,
        amountPaise: quote.amountPaise,
        itemsDigest: quote.itemsDigest,
      });
      if (!quoteOk) {
        throw new Error(
          'Cart items or total changed during payment. Please contact support with your payment ID.'
        );
      }

      paymentReferenceId = sanitizeText(razorpayPaymentId, 80);
      paymentStatus = 'Paid';
    }

    // Deduct stock atomically & build verified order items
    const orderItems: Order['items'] = [];
    for (const reqItem of input.items) {
      const product = db.products.find((p) => p.id === reqItem.productId && p.active)!;
      const sizeEntry = product.sizes.find((s) => s.size === reqItem.size)!;

      sizeEntry.stock -= reqItem.quantity;
      product.soldCount = (product.soldCount || 0) + reqItem.quantity;

      const requestedColor = sanitizeText(reqItem.colorName, 60);
      const matchedSwatch = requestedColor
        ? product.colorSwatches.find(
            (sw) => sw.name.toLowerCase() === requestedColor.toLowerCase()
          )
        : undefined;
      const colorName = matchedSwatch?.name || product.primaryColorName;
      const colorHex = matchedSwatch?.hex || product.primaryColorHex;
      const swatchThumb = matchedSwatch?.images?.find((img) => img.url)?.url;

      orderItems.push({
        productId: product.id,
        productSlug: product.slug,
        title: product.title,
        colorName,
        colorHex,
        size: reqItem.size,
        sku: sizeEntry.sku,
        price: product.price,
        quantity: reqItem.quantity,
        thumbnail: swatchThumb || product.images[0]?.url || '',
      });
    }

    if (quote.appliedCouponCode) {
      const cpn = db.coupons.find(
        (c) => c.active && c.code.toUpperCase() === quote.appliedCouponCode!.toUpperCase()
      );
      if (cpn) cpn.usageCount += 1;
    }

    const cleanAddress: DeliveryAddress = {
      fullName: sanitizeText(input.address.fullName, 120),
      phone: sanitizeText(input.address.phone, 24),
      email: sanitizeText(input.address.email, 160),
      line1: sanitizeText(input.address.line1, 220),
      line2: sanitizeText(input.address.line2, 220) || undefined,
      city: sanitizeText(input.address.city, 80),
      state: sanitizeText(input.address.state, 80),
      pincode: sanitizeText(input.address.pincode, 10),
    };

    const now = new Date().toISOString();
    const emailLower = cleanAddress.email.toLowerCase();
    let customer = db.customers.find(
      (c) => c.email.toLowerCase() === emailLower || c.phone === cleanAddress.phone
    );

    if (customer) {
      customer.name = cleanAddress.fullName;
      customer.phone = cleanAddress.phone;
      customer.email = cleanAddress.email;
      customer.city = cleanAddress.city;
      customer.state = cleanAddress.state;
      customer.pincode = cleanAddress.pincode;
      customer.addressLine1 = cleanAddress.line1;
      customer.totalOrders += 1;
      customer.totalSpent += quote.total;
      customer.lastOrderAt = now;
      customer.preferredSize = orderItems[0]?.size || customer.preferredSize;
    } else {
      customer = {
        id: `cust-${Date.now()}`,
        name: cleanAddress.fullName,
        email: cleanAddress.email,
        phone: cleanAddress.phone,
        city: cleanAddress.city,
        state: cleanAddress.state,
        pincode: cleanAddress.pincode,
        addressLine1: cleanAddress.line1,
        totalOrders: 1,
        totalSpent: quote.total,
        preferredSize: orderItems[0]?.size,
        firstOrderAt: now,
        lastOrderAt: now,
      };
      db.customers.unshift(customer);
    }

    const nextSeq = 1001 + db.orders.length;
    const orderNumber = `KS-${new Date().getFullYear()}-${nextSeq}`;

    const order: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      createdAt: now,
      customerId: customer.id,
      items: orderItems,
      address: cleanAddress,
      customerNote: sanitizeText(input.customerNote, 500) || undefined,
      paymentMode: input.paymentMode,
      paymentStatus,
      paymentReferenceId,
      fulfillmentStatus: 'Confirmed',
      subtotal: quote.subtotal,
      shippingFee: quote.shippingFee,
      codFee: quote.codFee,
      discountCode: quote.appliedCouponCode,
      discountAmount: quote.discountAmount,
      total: quote.total,
      tracking: {
        courierName: '',
        awbNumber: '',
        trackingUrl: '',
      },
      timeline: [
        {
          status: 'Confirmed',
          timestamp: now,
          note:
            input.paymentMode === 'COD'
              ? 'Order placed via Cash on Delivery'
              : `Razorpay ${input.paymentMode} payment verified (${paymentReferenceId})`,
        },
      ],
    };

    db.orders.unshift(order);
    return order;
  });
}

export interface UpdateOrderPatch {
  fulfillmentStatus?: FulfillmentStatus;
  paymentStatus?: PaymentStatus;
  adminNote?: string;
  courierName?: string;
  awbNumber?: string;
  trackingUrl?: string;
  ndrReason?: string;
  timelineNote?: string;
}

export async function updateOrder(
  orderId: string,
  patch: UpdateOrderPatch
): Promise<Order | null> {
  return mutateDb((db) => {
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return null;

    const now = new Date().toISOString();
    const prevStatus = order.fulfillmentStatus;

    if (patch.fulfillmentStatus && patch.fulfillmentStatus !== prevStatus) {
      order.fulfillmentStatus = patch.fulfillmentStatus;

      if (patch.fulfillmentStatus === 'Shipped' && !order.tracking.shippedAt) {
        order.tracking.shippedAt = now;
      }
      if (patch.fulfillmentStatus === 'Delivered') {
        order.tracking.deliveredAt = now;
        if (order.paymentMode === 'COD' && order.paymentStatus === 'COD Pending') {
          order.paymentStatus = 'Paid';
        }
      }

      if (patch.fulfillmentStatus === 'Cancelled' && prevStatus !== 'Cancelled') {
        for (const item of order.items) {
          const prod = db.products.find((p) => p.id === item.productId);
          const sz = prod?.sizes.find((s) => s.size === item.size);
          if (sz) sz.stock += item.quantity;
        }
      }

      order.timeline.push({
        status: patch.fulfillmentStatus,
        timestamp: now,
        note: sanitizeText(patch.timelineNote, 300) || undefined,
      });
    }

    if (patch.paymentStatus) order.paymentStatus = patch.paymentStatus;
    if (patch.adminNote !== undefined) order.adminNote = sanitizeText(patch.adminNote, 1000);
    if (patch.courierName !== undefined)
      order.tracking.courierName = sanitizeText(patch.courierName, 100);
    if (patch.awbNumber !== undefined)
      order.tracking.awbNumber = sanitizeText(patch.awbNumber, 80);
    if (patch.trackingUrl !== undefined)
      order.tracking.trackingUrl = sanitizeText(patch.trackingUrl, 400);
    if (patch.ndrReason !== undefined)
      order.tracking.ndrReason = sanitizeText(patch.ndrReason, 300);

    return order;
  });
}

export async function updateReturnRequest(
  requestId: string,
  patch: Partial<ReturnExchangeRequest> & { restockNow?: boolean }
): Promise<ReturnExchangeRequest | null> {
  return mutateDb((db) => {
    const req = db.returnRequests.find((r) => r.id === requestId);
    if (!req) return null;

    if (patch.status) req.status = patch.status;
    if (patch.resolutionNote !== undefined) {
      req.resolutionNote = sanitizeText(patch.resolutionNote, 500);
    }

    if (patch.restockNow && !req.restocked) {
      for (const product of db.products) {
        const sizeObj = product.sizes.find((s) => s.sku && s.sku === req.sku);
        if (sizeObj) {
          sizeObj.stock += 1;
          req.restocked = true;
          break;
        }
      }
    }

    return req;
  });
}

export async function createReturnRequest(
  payload: Omit<ReturnExchangeRequest, 'id' | 'createdAt' | 'restocked' | 'status'>
): Promise<ReturnExchangeRequest> {
  return mutateDb((db) => {
    const created: ReturnExchangeRequest = {
      orderId: sanitizeText(payload.orderId, 64),
      orderNumber: sanitizeText(payload.orderNumber, 40).toUpperCase(),
      customerName: sanitizeText(payload.customerName, 120),
      customerPhone: sanitizeText(payload.customerPhone, 24),
      itemTitle: sanitizeText(payload.itemTitle, 160),
      sku: sanitizeText(payload.sku, 64),
      originalSize: payload.originalSize,
      requestedSize: payload.requestedSize,
      type: payload.type === 'Return' ? 'Return' : 'Size Exchange',
      reason: sanitizeText(payload.reason, 600),
      id: `ret-${Date.now()}`,
      status: 'Pending Review',
      restocked: false,
      createdAt: new Date().toISOString(),
    };
    db.returnRequests.unshift(created);
    return created;
  });
}

export async function upsertCoupon(coupon: Coupon): Promise<Coupon> {
  return mutateDb((db) => {
    const idx = db.coupons.findIndex((c) => c.id === coupon.id);
    if (idx >= 0) db.coupons[idx] = coupon;
    else db.coupons.unshift(coupon);
    return coupon;
  });
}

export async function deleteCoupon(couponId: string): Promise<boolean> {
  return mutateDb((db) => {
    const before = db.coupons.length;
    db.coupons = db.coupons.filter((c) => c.id !== couponId);
    return db.coupons.length < before;
  });
}

export async function updateCustomerNotes(
  customerId: string,
  notes: string
): Promise<Customer | null> {
  return mutateDb((db) => {
    const c = db.customers.find((cust) => cust.id === customerId);
    if (!c) return null;
    c.notes = sanitizeText(notes, 1000);
    return c;
  });
}

export async function createHelpdeskTicket(payload: {
  name: string;
  email: string;
  phone: string;
  orderNumber?: string;
  subject: string;
  message: string;
}): Promise<HelpdeskTicket> {
  return mutateDb((db) => {
    if (!Array.isArray(db.helpdeskTickets)) db.helpdeskTickets = [];
    const seq = 101 + db.helpdeskTickets.length;
    const ticket: HelpdeskTicket = {
      id: `tkt-${Date.now()}`,
      ticketNumber: `HD-${new Date().getFullYear()}-${seq}`,
      name: sanitizeText(payload.name, 120),
      email: sanitizeText(payload.email, 160),
      phone: sanitizeText(payload.phone, 24),
      orderNumber: sanitizeText(payload.orderNumber, 40).toUpperCase() || undefined,
      subject: sanitizeText(payload.subject, 160),
      message: sanitizeText(payload.message, 1500),
      status: 'Open',
      createdAt: new Date().toISOString(),
    };
    db.helpdeskTickets.unshift(ticket);
    return ticket;
  });
}

export async function updateHelpdeskTicket(
  ticketId: string,
  patch: {
    status?: HelpdeskTicketStatus;
    adminNote?: string;
    replyText?: string;
  }
): Promise<HelpdeskTicket | null> {
  return mutateDb((db) => {
    if (!Array.isArray(db.helpdeskTickets)) db.helpdeskTickets = [];
    const ticket = db.helpdeskTickets.find((t) => t.id === ticketId);
    if (!ticket) return null;
    if (patch.status) ticket.status = patch.status;
    if (patch.adminNote !== undefined) {
      ticket.adminNote = sanitizeText(patch.adminNote, 1000);
    }
    if (patch.replyText !== undefined) {
      ticket.replyText = sanitizeText(patch.replyText, 1500);
      if (ticket.replyText) {
        ticket.repliedAt = new Date().toISOString();
      }
    }
    return ticket;
  });
}

export async function deleteHelpdeskTicket(ticketId: string): Promise<boolean> {
  return mutateDb((db) => {
    if (!Array.isArray(db.helpdeskTickets)) return false;
    const before = db.helpdeskTickets.length;
    db.helpdeskTickets = db.helpdeskTickets.filter((t) => t.id !== ticketId);
    return db.helpdeskTickets.length < before;
  });
}
