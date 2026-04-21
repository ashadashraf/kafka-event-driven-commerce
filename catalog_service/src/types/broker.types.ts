export enum CatalogEvent {
    CREATE_ORDER = 'create_order',
    CANCEL_ORDER = 'cancel_order',
    DISCONTINUE_PRODUCT = 'discontinue_product',
};

export type TOPIC_TYPE = 'OrderEvents' | 'CatalogEvents';

export interface MessageType {
    headers?: Record<string, any>;
    event: CatalogEvent;
    data: Record<string, any>;
}

export enum OrderStatus {
    PENDING = "pending",
    PROCESSING = "processing",
    COMPLETED = "completed",
    CANCELLED = "cancelled",
}
