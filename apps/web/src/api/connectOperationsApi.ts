import axios from 'axios';
import {applyAuthInterceptors} from './applyAuthInterceptors';
import {apiConfig} from './config';
import {PaymentFinancialReview} from './commerceApi';

export type OperationAction='retry'|'keep_paused'|'resume_delivery'|'close_refunded'|'not_dispatched'|'returned';
export type ConnectedOperation={
    paymentId:string;orderId:string;sellerId:string;connectedAccountId:string;mode:'test'|'live';
    state:'queued'|'running'|'review'|'resolved';paymentState:string;revision:number;failures:number;reason:string|null;
    requiresReview:boolean;financial:PaymentFinancialReview|null;checkedAt:string|null;
    deliveryRevision:number|null;deliveryState:string|null;allowedActions:OperationAction[];
    inventory:{allowedActions:OperationAction[];released:boolean;inventoryHash?:string;items?:{postId:string;title:string;condition:string|null}[]};
    history:{id:string;action:OperationAction;actorId:string;createdAt:string}[];
};
export type OperationRequest={requestId:string;action:OperationAction;expectedRevision:number;expectedDeliveryRevision?:number|null;confirmReview:true;
    expectedInventoryHash?:string;itemIds?:string[];confirmCompleteCustody?:boolean;confirmListingAccuracy?:boolean};
const api=axios.create({baseURL:apiConfig.userApiBaseUrl,headers:{'Content-Type':'application/json'}});
applyAuthInterceptors(api);
export async function listConnectedOperations(state:string,offset=0):Promise<{items:ConnectedOperation[]}>{return (await api.get('/commerce/connect-operations',{params:{state,offset,limit:25}})).data;}
export async function refreshConnectedOperation(item:ConnectedOperation):Promise<ConnectedOperation>{return (await api.post(`/commerce/connect-operations/${item.paymentId}/refresh`,{expectedRevision:item.revision})).data;}
export async function decideConnectedOperation(paymentId:string,body:OperationRequest):Promise<{decisionId:string;replayed:boolean;action:OperationAction}>{return (await api.post(`/commerce/connect-operations/${paymentId}/decide`,body)).data;}
