import express from "express";
import cors from 'cors';
import catalogRouter from "./api/catalog_routes";
import { httpLogger, HandleErrorWithLogger } from './utils'
import { ElasticSearchService } from "./services/elasticsearch.service";
import { AppEventListener } from "./utils/AppEventListener";

const app = express();
app.use(cors());
app.use(express.json());
app.use(httpLogger);

const elasticSearchService = new ElasticSearchService();
AppEventListener.instance.listen(elasticSearchService);

app.use("/", catalogRouter);

app.use(HandleErrorWithLogger);


export default app;