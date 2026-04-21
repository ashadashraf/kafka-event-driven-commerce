import { ICatalogRepository } from "../interface/catalogRepository.interface";
import { CatalogEvent } from "../types";
import { OrderWithLineItems } from "../types/message.type";
import { AppEventListener } from "../utils/AppEventListener";
import { ElasticSearchService } from "./elasticsearch.service";

export class CatalogService {

    private _repository: ICatalogRepository;

    constructor(repository: ICatalogRepository){
        this._repository = repository
    }
    
    async createProduct(input: any) {
        const data = await this._repository.create(input);
        if (!data.id) {
            throw new Error("unable to create product");
        }

        AppEventListener.instance.notify({
            event: "createProduct",
            data
        });
        
        return data;
    }

    async updateProduct(input: any) {
        const data = await this._repository.update(input);
        if (!data.id) {
            throw new Error("unable to update product");
        }
        // emit event to update record in Elastic search
        AppEventListener.instance.notify({
            event: "updateProduct",
            data
        });
        return data;
    }

    // instead of this we will get product from Elastic search
    async getProducts(limit: number, offset: number, search: string) {
        const elkService = new ElasticSearchService();
        const products = await elkService.searchProduct(search);        
        // const products = await this._repository.find(limit, offset);
        return products
    }

    async getProduct(id: number) {
        const product = await this._repository.findOne(id);
        return product
    }

    async deleteProduct(id: number) {
        const response = await this._repository.delete(id);
        if (!response) {
            throw new Error("unable to delete product");
        }
        // delete record from Elastic search
        AppEventListener.instance.notify({
            event: "deleteProduct",
            data: { id }
        });
        return response
    }

    async getProductStock(ids: number[]) {
        const products = await this._repository.findStock(ids);
        if (!products) {
            throw new Error("unable to find product stock details");
        }
        return products;
    }

    async handleBrokerMessage(message: any) {
        console.log("Catalog service received message", message);
        const event: CatalogEvent = message.event;
        if ([CatalogEvent.CREATE_ORDER, CatalogEvent.CANCEL_ORDER].includes(event)) {
            const orderData = message.data as OrderWithLineItems;
            const { orderItems } = orderData;
            orderItems.forEach(async (item) => {
                console.log("Updating stock for product", item.productId, item.qty);
                const product = await this.getProduct(item.productId);
                if (!product) {
                    console.log("Product not found during stock update for create order", item.productId);
                } else {
                    let updatedStock: number;
                    
                    // update stock
                    if (CatalogEvent.CREATE_ORDER === event) {
                        updatedStock = product.stock - item.qty;
                    } else {
                        updatedStock = product.stock + item.qty;
                    }
                    await this.updateProduct({ ...product, stock: updatedStock });
                }
            });
        } else {
            console.log("Unmatching event", event);
        }
    }
}