// Every visible string and every spoken line, in Vietnamese and English.
// The language is part of the server state (host menu), so the OBS view follows the host's choice.
// tools/build-audio.py reads VOICE from this file to generate the commentator clips.
export const LANGS=['vi','en'];
export const STR={
 vi:{
  htmlLang:'vi',tagline:'Ronaldo đối đầu Messi · phe nào đông hơn, mạnh hơn?',
  // stage
  moreFans:'ĐÔNG HƠN',side:'PHE',morePower:'MẠNH HƠN',fans:'fan',
  lobby:'CHỌN PHE!',lobbySub:'Trận đấu bắt đầu sau',kickoff:'BÓNG LĂN!',play:'HIỆP ĐẤU',stoppage:'30 GIÂY CUỐI · LỰC ×1,5',
  goal:'VÀOOO!',scores:'ghi bàn!',crowdScorer:'Cả khán đài',equalizer:'GỠ HÒA!',fulltime:'HẾT GIỜ!',
  shootout:'LUÂN LƯU',shootoutSub:'Thả tim thật nhanh! Phe đẩy mạnh hơn sẽ sút vào',kickN:'Lượt',
  victory:'CHIẾN THẮNG!',draw:'HÒA!',byGoals:'thắng nhờ ghi nhiều bàn hơn',byShootout:'thắng trên chấm luân lưu',byFans:'thắng vì ĐÔNG FAN hơn',byPower:'thắng vì MẠNH hơn',drawSub:'Hai phe ngang tài ngang sức',
  topFans:'TOP FAN',mvp:'CẦU THỦ XUẤT SẮC',session:'CẢ BUỔI LIVE',wins:'thắng',draws:'hòa',nextMatch:'Trận mới sau',
  type7:'Gõ 7',type10:'Gõ 10',toJoin:'để vào phe',heartsPush:'♥ Thả tim = đẩy bóng',commentPush:'💬 Bình luận = cổ vũ',
  golden:'HIỆP ĐẤU VÀNG ×2',paused:'TẠM DỪNG',pausedSub:'Trận đấu sẽ tiếp tục ngay',
  joined:'vào phe',switched:'đổi sang phe',autoJoined:'được xếp vào phe',welcome:'Chào mừng',follow:'Cảm ơn đã follow!',hint:'Gõ 7 (Ronaldo) hoặc 10 (Messi) để chọn phe',
  gift1:'SÚT XA',gift2:'ĐÁ PHẠT CONG',gift3:'SIÊU PHẨM',gift4:'HIỆP VÀNG ×2',coins:'xu',noFans:'Chưa có fan · gõ',more:'khác',
  ticker:['Gõ 7 để theo RONALDO · Gõ 10 để theo MESSI','Thả tim liên tục để đẩy bóng về khung thành đối phương','Quà: 1+ Sút xa · 10+ Đá phạt cong · 99+ Siêu phẩm · 299+ Hiệp vàng ×2','Phe bị dẫn 2 bàn được tiếp sức +25% · 30 giây cuối lực ×1,5','Hòa thì đá luân lưu · vẫn hòa thì phe ĐÔNG FAN hơn thắng'],
  // host panel
  ui:{status:'Đang khởi động',demoTab:'Chơi thử',liveTab:'TikTok LIVE',username:'Tên TikTok đang LIVE',connect:'Kết nối',disconnect:'Ngắt LIVE',connecting:'Đang kết nối…',keyNote:'Nhập key ở cửa sổ khởi động trên máy (MO-GAME-CO-KEY.cmd).',
   control:'ĐIỀU KHIỂN',pause:'Ⅱ Tạm dừng',resume:'▶ Tiếp tục',next:'⏭ Bỏ qua pha',auto:'Tự thêm fan ảo (chỉ chơi thử)',duration:'Thời lượng trận',seconds:'giây',
   try:'THỬ TƯƠNG TÁC',addFans:'＋ Thêm 8 fan ảo',person:'Người xem',follow:'♡ Follow',likes:'♥ Thả 15 tim',send:'Gửi',chatPh:'Bình luận thử: 7 / 10 / vào',
   g1:'Sút xa',g2:'Đá phạt cong',g3:'Siêu phẩm',g4:'Hiệp vàng',
   broadcast:'PHÁT SÓNG & ÂM THANH',sound:'♬ Bật âm thanh',mute:'♬ Tắt âm thanh',view:'⛶ Màn hình 9:16',speech:'Giọng bình luận viên',music:'Nhạc nền',crowd:'Tiếng khán đài',effects:'Hiệu ứng',master:'Âm lượng tổng',preview:'Nghe thử giọng',
   rules:'CÁCH CHƠI',rule1:'<b>Gõ 7</b> theo Ronaldo, <b>gõ 10</b> theo Messi (đổi phe 1 lần mỗi trận).',rule2:'<b>Thả tim</b> và <b>bình luận</b> để đẩy bóng. Bóng chạm lưới = 1 bàn.',rule3:'Quà: 1+ Sút xa · 10+ Đá phạt cong · 99+ Siêu phẩm · 299+ Hiệp vàng ×2 (10 giây). Quà không tự ghi bàn.',
   log:'DIỄN BIẾN',hall:'▣ Bảng vàng fan',hallTitle:'BẢNG VÀNG FAN',hallEmpty:'Chưa có dữ liệu. Chơi xong một trận để ghi tên.',resetTally:'Xóa tỉ số cả buổi',confirmReset:'Xóa tỉ số thắng/thua của cả buổi?',
   language:'Ngôn ngữ',live:'TIKTOK LIVE',demo:'CHẾ ĐỘ CHƠI THỬ',serverReady:'Máy chủ sẵn sàng',connected:'Đã nối TikTok LIVE',browserDemo:'Bản chơi thử trên trình duyệt',reconnecting:'Đang nối lại máy chủ…',
   needServer:'Cần chạy MO-GAME-CO-KEY.cmd trên Windows để nối TikTok.',disconnectFirst:'Ngắt LIVE trước khi về chơi thử',audioFail:'Không bật được âm thanh, thử lại.',fsFail:'Trình duyệt không hỗ trợ toàn màn hình',
   connectedToast:'Đã kết nối. Chờ khán giả tương tác.',exitBroadcast:'Thoát màn phát sóng',audioReady:'Âm thanh sẵn sàng',audioOff:'Bật âm thanh để nghe bình luận viên',audioOther:'Âm thanh đang phát ở tab khác',
   errors:{'demo-only':'Chỉ dùng được ở chế độ chơi thử','busy':'Chờ pha hiện tại kết thúc','paused':'Đang tạm dừng',
    'bad-username':'Tên TikTok không hợp lệ','connecting':'Đang kết nối, vui lòng chờ','switch-room':'Ngắt LIVE trước khi đổi phòng','no-key':'Thiếu key. Đóng máy chủ chơi thử và mở MO-GAME-CO-KEY.cmd',
    'sign-tokens':'Dịch vụ ký chưa trả token hợp lệ. Kiểm tra quyền của key và trạng thái dịch vụ.','offline':'Tài khoản chưa LIVE hoặc LIVE đã kết thúc.','rate':'Dịch vụ đang giới hạn tần suất. Chờ một lúc rồi kết nối lại.','connect-fail':'Không kết nối được TikTok. Kiểm tra tài khoản LIVE, mạng và quyền của key.',
    'reconnect-first':'Kết nối lại LIVE để tiếp tục trận','too-large':'Yêu cầu quá lớn','Invalid action':'Thao tác không hợp lệ','Invalid language':'Ngôn ngữ không hợp lệ'},
   st:{demo:'Chơi thử trên máy','connecting':'Đang kết nối TikTok…','connected':'Đã nối @{u}','disconnected':'Mất kết nối TikTok. Game tạm dừng; bấm Ngắt LIVE rồi kết nối lại.','conn-error':'Lỗi kết nối TikTok (đã ẩn chi tiết).','manual-off':'Đã ngắt LIVE. Trận tạm dừng.','save-fail':'Không lưu được dữ liệu. Kiểm tra quyền thư mục data.','loop-error':'Tạm dừng do lỗi vòng lặp game','skipped':'Bỏ qua một sự kiện thiếu dữ liệu','failed':'Kết nối thất bại',
    'gift-loading':'Đang tải danh mục quà…','gift-ready':'Danh mục: {u} quà','gift-none':'Không tải được danh mục quà; quà có sẵn giá vẫn hoạt động','gift-partial':'Quà thiếu dữ liệu hoặc combo chưa kết thúc'}},
  log:{join:'{n} vào phe {t}',switch:'{n} đổi sang phe {t}',goal:'⚽ {t} ghi bàn! {s}',gift:'{n} tặng {c} xu · {g}',golden:'✨ Hiệp vàng cho phe {t}',result:'🏆 {t} thắng {s}',draw:'🤝 Hòa {s}',kickoff:'Bóng lăn – trận {r}',shootout:'Luân lưu!',follow:'{n} đã follow'}
 },
 en:{
  htmlLang:'en',tagline:'Ronaldo vs Messi · which side is bigger and stronger?',
  moreFans:'MORE FANS',side:'TEAM',morePower:'MORE POWER',fans:'fans',
  lobby:'PICK YOUR SIDE!',lobbySub:'Kick-off in',kickoff:'KICK-OFF!',play:'MATCH',stoppage:'LAST 30 SECONDS · POWER ×1.5',
  goal:'GOOOAL!',scores:'scores!',crowdScorer:'The whole crowd',equalizer:'EQUALISER!',fulltime:'FULL TIME!',
  shootout:'PENALTIES',shootoutSub:'Tap hearts fast! The side pushing harder scores',kickN:'Kick',
  victory:'VICTORY!',draw:'DRAW!',byGoals:'win on goals',byShootout:'win on penalties',byFans:'win with MORE FANS',byPower:'win with MORE POWER',drawSub:'Perfectly matched',
  topFans:'TOP FANS',mvp:'PLAYER OF THE MATCH',session:'THIS LIVE',wins:'wins',draws:'draws',nextMatch:'Next match in',
  type7:'Type 7',type10:'Type 10',toJoin:'to join',heartsPush:'♥ Hearts push the ball',commentPush:'💬 Comments cheer',
  golden:'GOLDEN TIME ×2',paused:'PAUSED',pausedSub:'The match will resume shortly',
  joined:'joined',switched:'switched to',autoJoined:'was placed with',welcome:'Welcome',follow:'Thanks for following!',hint:'Type 7 (Ronaldo) or 10 (Messi) to pick a side',
  gift1:'LONG SHOT',gift2:'CURLER',gift3:'SCREAMER',gift4:'GOLDEN ×2',coins:'coins',noFans:'No fans yet · type',more:'more',
  ticker:['Type 7 for RONALDO · Type 10 for MESSI','Keep tapping hearts to push the ball into the other goal','Gifts: 1+ Long shot · 10+ Curler · 99+ Screamer · 299+ Golden ×2','2 goals down? Your side gets +25% · last 30 seconds power ×1.5','Draw means penalties · still level? The side with MORE FANS wins'],
  ui:{status:'Starting up',demoTab:'Demo',liveTab:'TikTok LIVE',username:'TikTok LIVE username',connect:'Connect',disconnect:'Disconnect LIVE',connecting:'Connecting…',keyNote:'Enter your key in the desktop launcher (MO-GAME-CO-KEY.cmd).',
   control:'CONTROL',pause:'Ⅱ Pause',resume:'▶ Resume',next:'⏭ Skip phase',auto:'Auto-add demo fans (demo only)',duration:'Match length',seconds:'seconds',
   try:'TRY INTERACTIONS',addFans:'＋ Add 8 demo fans',person:'Viewer',follow:'♡ Follow',likes:'♥ Send 15 hearts',send:'Send',chatPh:'Test comment: 7 / 10 / go',
   g1:'Long shot',g2:'Curler',g3:'Screamer',g4:'Golden time',
   broadcast:'BROADCAST & AUDIO',sound:'♬ Enable audio',mute:'♬ Mute audio',view:'⛶ 9:16 view',speech:'Commentator voice',music:'Music',crowd:'Crowd',effects:'Effects',master:'Master volume',preview:'Preview voice',
   rules:'HOW TO PLAY',rule1:'<b>Type 7</b> for Ronaldo, <b>type 10</b> for Messi (one switch per match).',rule2:'<b>Hearts</b> and <b>comments</b> push the ball. Ball in the net = goal.',rule3:'Gifts: 1+ Long shot · 10+ Curler · 99+ Screamer · 299+ Golden ×2 (10 s). Gifts never score on their own.',
   log:'MATCH LOG',hall:'▣ Fan hall of fame',hallTitle:'FAN HALL OF FAME',hallEmpty:'No data yet. Finish a match to get listed.',resetTally:'Reset session score',confirmReset:'Reset the win/draw tally for this session?',
   language:'Language',live:'TIKTOK LIVE',demo:'DEMO MODE',serverReady:'Local server ready',connected:'Connected to TikTok LIVE',browserDemo:'Browser demo',reconnecting:'Reconnecting to server…',
   needServer:'Run MO-GAME-CO-KEY.cmd on Windows to connect TikTok.',disconnectFirst:'Disconnect LIVE before switching to demo',audioFail:'Audio could not start. Please try again.',fsFail:'Full screen is unavailable in this browser',
   connectedToast:'Connected. Waiting for LIVE interactions.',exitBroadcast:'Exit broadcast view',audioReady:'Audio ready',audioOff:'Enable audio to hear the commentator',audioOther:'Audio is active in another tab',
   errors:{'demo-only':'Demo mode only','busy':'Wait for the current phase to finish','paused':'The game is paused',
    'bad-username':'Invalid TikTok username','connecting':'Connecting, please wait','switch-room':'Disconnect before switching rooms','no-key':'Missing key. Close the demo server and open MO-GAME-CO-KEY.cmd',
    'sign-tokens':'The signing service returned no valid tokens. Check key permissions and service status.','offline':'This account is offline or the LIVE has ended.','rate':'The service is rate-limiting requests. Please wait before reconnecting.','connect-fail':'Could not connect to TikTok. Check the LIVE account, network and key permissions.',
    'reconnect-first':'Reconnect to LIVE to resume this match','too-large':'Request too large','Invalid action':'Invalid action','Invalid language':'Invalid language'},
   st:{demo:'Local demo','connecting':'Connecting to TikTok…','connected':'Connected to @{u}','disconnected':'TikTok disconnected. Game paused; click Disconnect LIVE, then reconnect.','conn-error':'TikTok connection error. Sensitive details are hidden.','manual-off':'Disconnected from LIVE. Match paused.','save-fail':'Cannot save data. Check permissions for the data folder.','loop-error':'Paused due to a game loop error','skipped':'Skipped an incomplete event','failed':'Connection failed',
    'gift-loading':'Loading gift catalog…','gift-ready':'Catalog: {u} gifts ready','gift-none':'Gift catalog unavailable; gifts with event prices still work','gift-partial':'Gift data is incomplete or the combo is still active'}},
  log:{join:'{n} joined {t}',switch:'{n} switched to {t}',goal:'⚽ {t} scores! {s}',gift:'{n} sent {c} coins · {g}',golden:'✨ Golden time for {t}',result:'🏆 {t} wins {s}',draw:'🤝 Draw {s}',kickoff:'Kick-off – match {r}',shootout:'Penalties!',follow:'{n} followed'}
 }
};
export const t=(lang,key)=>{const L=STR[lang]||STR.vi;return key.split('.').reduce((o,k)=>o?.[k],L)??key.split('.').reduce((o,k)=>o?.[k],STR.vi)??key};
export const fmt=(s,v)=>String(s).replace(/\{(\w)\}/g,(_,k)=>v[k]??'');
// Spoken commentator lines. Clip id in the manifest = `${lang}-${id}`.
export const VOICE={
 vi:{
  lobby:'Chào mừng đến trận siêu kinh điển! Gõ bảy để theo Ronaldo, gõ mười để theo Messi!',
  kickoff:'Ba! Hai! Một! Bóng lăn!',
  'goal-R':'Vàoooo! Ronaldo ghi bàn!','goal-M':'Vàoooo! Messi ghi bàn!',
  equalizer:'Gỡ hòa rồi! Trận đấu lại cân bằng!',
  stoppage:'Ba mươi giây cuối cùng! Lực đẩy tăng gấp rưỡi!',
  fulltime:'Hết giờ!',
  shootout:'Hòa rồi! Bước vào loạt luân lưu! Thả tim thật nhanh!',
  'win-R':'Chiến thắng thuộc về phe Ronaldo!','win-M':'Chiến thắng thuộc về phe Messi!',draw:'Trận đấu khép lại với tỉ số hòa!',
  gift1:'Cú sút xa!',gift2:'Đá phạt cong tuyệt đẹp!',gift3:'Siêu phẩm! Không thể tin nổi!',gift4:'Hiệp đấu vàng! Lực đẩy nhân đôi!',
  follow:'Cảm ơn bạn đã theo dõi!','join-R':'Thêm một fan Ronaldo!','join-M':'Thêm một fan Messi!'
 },
 en:{
  lobby:'Welcome to the derby of the century! Type seven for Ronaldo, type ten for Messi!',
  kickoff:'Three! Two! One! Kick off!',
  'goal-R':'Goooal! Ronaldo scores!','goal-M':'Goooal! Messi scores!',
  equalizer:'The equaliser! We are level again!',
  stoppage:'Last thirty seconds! Power times one and a half!',
  fulltime:'Full time!',
  shootout:'All square! It goes to penalties! Tap those hearts!',
  'win-R':'Victory goes to team Ronaldo!','win-M':'Victory goes to team Messi!',draw:'It ends all square!',
  gift1:'Long shot!',gift2:'What a curler!',gift3:'A screamer! Unbelievable!',gift4:'Golden time! Double power!',
  follow:'Thanks for the follow!','join-R':'Another Ronaldo fan!','join-M':'Another Messi fan!'
 }
};
