// Preserve the participant identity independently of changing display names/avatars.
export function profileImages(data={}) {
 const u=data.user||data;
 const candidates=[u.avatar,u.profilePictureUrl,...(u.avatarUrls||[]),...(u.avatarLarge?.urlList||u.avatarLarge?.url_list||[]),...(u.avatarMedium?.urlList||u.avatarMedium?.url_list||[]),...(u.avatarThumb?.urlList||u.avatarThumb?.url_list||[]),data.profilePictureUrl];
 return [...new Set(candidates.filter(x=>typeof x==='string'&&(x.startsWith('https://')||/^\/avatars\/[a-z0-9-]+\.svg$/.test(x))))].slice(0,6);
}
export function demoAvatar(id){let n=0;for(const char of String(id))n=(n*31+char.charCodeAt(0))>>>0;return `/avatars/crew-${n%8}.svg`}
