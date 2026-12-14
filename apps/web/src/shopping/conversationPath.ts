type ConversationLink={partnerUserId:string;conversationId:string;showroomContext?:{postId?:string|null;orderId?:string|null;bundleItems?:Array<{postId:string}>}|null};
export function conversationPath(item:ConversationLink){
 const params=new URLSearchParams({userId:item.partnerUserId,conversationId:item.conversationId});
 const context=item.showroomContext;
 if(context?.postId)params.set('showroomPostId',context.postId);
 if(context?.orderId)params.set('orderId',context.orderId);
 if(context?.bundleItems?.length)params.set('bundle',context.bundleItems.map(p=>p.postId).join(','));
 return `/messages?${params}`;
}
