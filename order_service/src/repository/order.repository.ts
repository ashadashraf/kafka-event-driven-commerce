import { eq } from "drizzle-orm";
import { DB } from "../db/db.connection";
import { orderLineItems, orders } from "../db/schema";
import { OrderWithLineItems } from "../dto/orderRequest.dto";

export type OrderRepositoryType = {
    createOrder:(lineItem: OrderWithLineItems) => Promise<number>;
    findOrder: (id: number) => Promise<OrderWithLineItems | null>;
    findOrderByNumber: (orderNumber: number) => Promise<OrderWithLineItems | null>;
    updateOrder: (id: number, status: string) => Promise<OrderWithLineItems>;
    updateOrderByNumber: (orderNumber: number, status: string) => Promise<OrderWithLineItems>;
    deleteOrder: (id: number) => Promise<boolean>;
    findOrdersByCustomerId: (customerId: number) => Promise<OrderWithLineItems[]>;
};

const createOrder = async (lineItem: OrderWithLineItems): Promise<number> => {
    const result = await DB.insert(orders)
        .values({
            customerId: lineItem.customerId,
            orderNumber: lineItem.orderNumber,
            status: lineItem.status,
            txnId: lineItem.txnId,
            amount: lineItem.amount,
        })
        .returning();
        
    const [{ id }] = result;
    
    if (id > 0) {
        for (const item of lineItem.orderItems) {
            await DB.insert(orderLineItems)
                .values({
                    orderId: id,
                    itemName: item.itemName,
                    price: String(item.price),
                    qty: item.qty,
                })
                .execute();
        }
    }

    return id;
};

const findOrder = async (id: number): Promise<OrderWithLineItems | null> => {
    const order = await DB.query.orders.findFirst({
        where: (orders, { eq }) => eq(orders.id, id),
        with: {
            lineItems: true,
        },
    });

    if (!order) {
        throw Error("Order not found");
    }

    return order as unknown as OrderWithLineItems;
};

const findOrderByNumber = async (orderNumber: number): Promise<OrderWithLineItems | null> => {
    const order = await DB.query.orders.findFirst({
        where: (orders, { eq }) => eq(orders.orderNumber, orderNumber),
        with: {
            lineItems: true,
        },
    });

    if (!order) {
        throw Error("Order not found");
    }

    return order as unknown as OrderWithLineItems;
};

const updateOrder = async (id: number, status: string): Promise<OrderWithLineItems> => {
    await DB.update(orders)
        .set({
            status: status,
        })
        .where(eq(orders.id, id))
        .execute();

    const order = await findOrder(id);
    if (!order) {
        throw Error("Order not found");
    }
    return order;
};

const updateOrderByNumber = async (orderNumber: number, status: string): Promise<OrderWithLineItems> => {
    await DB.update(orders)
        .set({
            status: status,
        })
        .where(eq(orders.orderNumber, orderNumber))
        .execute();

    const order = await findOrderByNumber(orderNumber);
    if (!order) {
        throw Error("Order not found");
    }
    return order;
};

const deleteOrder = async (id: number): Promise<boolean> => {
    await DB.delete(orders)
        .where(eq(orders.id, id))
        .execute();

    return true;
};

const findOrdersByCustomerId = async (customerId: number): Promise<OrderWithLineItems[]> => {
    const orders = await DB.query.orders.findMany({
        where: (orders, { eq }) => eq(orders.customerId, customerId),
        with: {
            lineItems: true
        },
    });
    return orders as unknown as OrderWithLineItems[];
};

export const OrderRepository: OrderRepositoryType = {
    createOrder,
    findOrder,
    findOrderByNumber,
    updateOrder,
    updateOrderByNumber,
    deleteOrder,
    findOrdersByCustomerId,
};