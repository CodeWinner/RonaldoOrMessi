import {profileImages} from './dist/profiles.mjs';
export function userFrom(e){const u=e.user||e;const id=String(u.id||u.userId||u.uniqueId||'');return {id,name:u.nickname||u.uniqueId||'Fan',avatar:profileImages(e)[0]||'',avatarUrls:profileImages(e)}}
export function eventId(e){return String(e.msgId||e.messageId||e.common?.msgId||'')}
export function normalizeGift(e,catalog=new Map()){
 const user=userFrom(e);if(!user.id)return null;const details=e.gift||e.giftDetails||{};const ext=e.extendedGiftInfo||{};const id=[details.id,e.giftId,details.giftId,ext.id].map(String).find(x=>/^\d+$/.test(x)&&x!=='0');const cat=catalog.get(id)||{};
 const type=Number(details.type??e.giftType??ext.type??cat.type);const combo=type===1||details.combo===true||e.combo===true;if(combo&&!([true,1,'1'].includes(e.repeatEnd)))return null;
 const price=Number(details.diamondCount??e.diamondCount??ext.diamond_count??ext.diamondCount??cat.price);const count=Number(e.repeatCount??1);const coins=price*count;if(!Number.isSafeInteger(price)||price<=0||!Number.isSafeInteger(count)||count<=0||!Number.isSafeInteger(coins)||coins>10000000)return null;
 const group=String(e.groupId||e.giftGroupId||'');const msg=eventId(e);const key=combo&&group?`combo:${user.id}:${id}:${group}`:msg?`gift:${msg}`:'';if(!key)return null;return {user,coins,key}
}
