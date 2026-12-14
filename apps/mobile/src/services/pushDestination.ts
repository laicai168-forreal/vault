export type PushDestination={notificationId:string;conversationId:string;partnerUserId:string;showroomPostId?:string;orderId?:string};
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export function pushDestination(data:Record<string,unknown>):PushDestination|null{
 if(typeof data.notificationId!=='string'||!uuid.test(data.notificationId)||typeof data.partnerUserId!=='string'||!uuid.test(data.partnerUserId)||typeof data.conversationId!=='string'||data.conversationId.length>250)return null;
 if(data.showroomPostId!==undefined&&(typeof data.showroomPostId!=='string'||!uuid.test(data.showroomPostId)))return null;
 if(data.orderId!==undefined&&(typeof data.orderId!=='string'||!uuid.test(data.orderId)))return null;
 return data as PushDestination;
}
