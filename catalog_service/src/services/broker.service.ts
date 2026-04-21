import { Consumer, Producer } from "kafkajs";
import { CatalogService } from "./catalog.service";
import { MessageBroker } from "../utils";
import { CatalogEvent } from "../types";

export class BrokerService {
    private producer: Producer | null = null;
    private consumer: Consumer | null = null;
    private catalogService: CatalogService;

    constructor(catalogService: CatalogService) {
        this.catalogService = catalogService;
    }

    public async initializeBroker() {
        this.producer = await MessageBroker.connectProducer<Producer>();
        this.producer.on("producer.connect", async () => {
            console.log("Catalog Service Producer connected successfully");
        });

        this.consumer = await MessageBroker.connectConsumer<Consumer>();
        this.consumer.on("consumer.connect", async () => {
            console.log("Catalog Service Consumer connected successfully");
        });
        
        // keep listening to consumer events
        // perform the action based on the event
        await MessageBroker.subscribe(
            this.catalogService.handleBrokerMessage.bind(this.catalogService), 
            "CatalogEvents"
        );
    }

    // publish discontinued product event
    public async sendDeleteProductMessage(data: any) {
        await MessageBroker.publish({
            event: CatalogEvent.DISCONTINUE_PRODUCT,
            topic: "OrderEvents",
            headers: {},
            message: data,
        });
    }
}