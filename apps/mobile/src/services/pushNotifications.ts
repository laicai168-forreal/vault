import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import {Platform} from 'react-native';
import {apiConfig} from '../config/api';
import {apiFetch} from './apiClient';

const INSTALL='garajoy.push.installation.v1',BINDING='garajoy.push.binding.v1';
let activeConversation:string|null=null;
export function setActivePushConversation(id:string|null){activeConversation=id;}
Notifications.setNotificationHandler({handleNotification:async notification=>{
 const same=typeof notification.request.content.data?.conversationId==='string'&&notification.request.content.data.conversationId===activeConversation;
 return {shouldShowBanner:!same,shouldShowList:!same,shouldPlaySound:!same,shouldSetBadge:true};
}});
export { pushDestination } from './pushDestination';
let registration: Promise<string> | null = null;
export function registerMobilePush(requestPermission=true):Promise<string>{
 if (registration) return registration;
 registration = registerDevice(requestPermission).finally(() => { registration = null; });
 return registration;
}
async function registerDevice(requestPermission:boolean):Promise<string>{
 if(Platform.OS!=='ios'&&Platform.OS!=='android')return 'Notifications are available in the mobile app.';
 if(!Device.isDevice)return 'Use a physical device to enable push notifications.';
 if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('messages',{name:'Messages and quotes',importance:Notifications.AndroidImportance.HIGH});
 let permission=await Notifications.getPermissionsAsync();
 if(!permission.granted&&permission.canAskAgain&&requestPermission)permission=await Notifications.requestPermissionsAsync();
 if(!permission.granted){await revokeBinding();return 'Notifications are off. You can enable them in your phone settings.';}
 const projectId=Constants.easConfig?.projectId||Constants.expoConfig?.extra?.eas?.projectId;
 if(!projectId)throw new Error('This build is missing notification configuration.');
 const token=(await Notifications.getExpoPushTokenAsync({projectId})).data;
 let deviceId=await AsyncStorage.getItem(INSTALL);
 if(!deviceId){deviceId=Crypto.randomUUID();await AsyncStorage.setItem(INSTALL,deviceId);}
 const existing=await AsyncStorage.getItem(BINDING);
 const revokeSecret=existing ? JSON.parse(existing).revokeSecret : Crypto.randomUUID().replace(/-/g,'')+Crypto.randomUUID().replace(/-/g,'');
 // Save the revoke capability before registration, so an uncertain response can still be cleaned up.
 await AsyncStorage.setItem(BINDING,JSON.stringify({deviceId,revokeSecret}));
 await apiFetch(`${apiConfig.userApiBaseUrl}/push/devices`,{auth:'required',method:'POST',body:JSON.stringify({deviceId,revokeSecret,token,platform:Platform.OS}),fallbackMessage:'Could not enable notifications. Please try again.'});
 return 'Chat and quote notifications are enabled on this device.';
}
export async function unregisterMobilePush(){
 try { await registration; } catch {}
 await revokeBinding();
}
async function revokeBinding(){
 const value=await AsyncStorage.getItem(BINDING);if(!value)return;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
 try{
  const response=await fetch(`${apiConfig.userApiBaseUrl}/push/devices/revoke`,{method:'POST',headers:{'Content-Type':'application/json'},body:value,signal:controller.signal});
  if(response.ok)await AsyncStorage.removeItem(BINDING);
 }catch{/* Retry cleanup on the next signed-out launch. Bodies never contain chat previews. */}
 finally{clearTimeout(timer);}
 try{await Notifications.dismissAllNotificationsAsync();await Notifications.setBadgeCountAsync(0);}catch{}
}
