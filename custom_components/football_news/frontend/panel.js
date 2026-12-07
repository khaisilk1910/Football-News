/* Football News v2026.11.26.2 - detailed Zalo goal alerts (backend). */
const FN_WORDS = {
  vi: {
    live:'Trực tiếp',fixtures:'Lịch thi đấu',results:'Kết quả',table:'Bảng xếp hạng',news:'Tin tức',overview:'Tổng quan',
    dashboard:'Trung tâm bóng đá',subtitle:'Tỷ số trực tiếp, lịch thi đấu, kết quả và tin tức trong một nơi',
    updated:'Cập nhật',data:'Dữ liệu',next:'Trận sắp tới',matches:'Trận đấu',ongoing:'Đang diễn ra',
    recent:'Kết quả gần đây',latest:'Tin mới nhất',all:'Tất cả',refresh:'Làm mới',settings:'Cài đặt',
    configure:'Cấu hình thông báo và đội yêu thích tại',integrations:'Thiết bị & dịch vụ',
    waiting:'Đang kết nối nguồn dữ liệu…',none:'Chưa có dữ liệu phù hợp',noLive:'Hiện không có trận đấu trực tiếp.',
    noNews:'Tin tức chưa có sẵn từ nguồn dữ liệu.',noTable:'Chưa có bảng xếp hạng.',source:'Nguồn',
    rank:'Hạng',team:'Đội bóng',played:'Trận',wins:'Thắng',draws:'Hòa',losses:'Thua',diff:'Hiệu số',pts:'Điểm',
    kickoff:'Bắt đầu',final:'Kết thúc',pregame:'Chưa bắt đầu',unknown:'Chưa xác định',error:'Sự cố tải dữ liệu',
    read:'Xem bài gốc',details:'Chi tiết',events:'Diễn biến',statistics:'Thống kê',attendance:'Khán giả',close:'Đóng',noDetails:'Nguồn chưa cung cấp chi tiết trận này.',loadingDetails:'Đang lấy chi tiết trận đấu…',timezone:'Múi giờ',view:'Xem tất cả',browser:'Thời gian theo thiết bị của bạn',
    note:'Football News lấy dữ liệu từ API công khai không chính thức của ESPN. Thời gian và kết quả có thể thay đổi.',
    stale:'Nếu dữ liệu chưa cập nhật, hãy thử làm mới.',connectionHelp:'Kiểm tra log và cấu hình tích hợp. Có thể thử tải lại trang hoặc khởi động lại Home Assistant.',setupHelp:'Chưa có giải đấu được cấu hình. Vào Cài đặt → Thiết bị & dịch vụ → Thêm tích hợp → Football News, sau đó chọn giải đấu.',logo:'Biểu tượng Football News',
  },
  en: {
    live:'Live',fixtures:'Fixtures',results:'Results',table:'Standings',news:'News',overview:'Overview',
    dashboard:'Football centre',subtitle:'Live scores, fixtures, results and news in one place',
    updated:'Updated',data:'Data',next:'Next match',matches:'Matches',ongoing:'In progress',
    recent:'Recent results',latest:'Latest news',all:'All',refresh:'Refresh',settings:'Settings',
    configure:'Configure notifications and favorite team under',integrations:'Devices & services',
    waiting:'Connecting to the data source…',none:'No matching data available',noLive:'No live matches currently.',
    noNews:'News is not available from this source.',noTable:'Standings are not available.',source:'Source',
    rank:'Rank',team:'Team',played:'Played',wins:'W',draws:'D',losses:'L',diff:'GD',pts:'Pts',
    kickoff:'Kickoff',final:'Full time',pregame:'Scheduled',unknown:'Not confirmed',error:'Data update issue',
    read:'Read source',details:'Details',events:'Match events',statistics:'Statistics',attendance:'Attendance',close:'Close',noDetails:'Further match details are unavailable.',loadingDetails:'Loading match details…',timezone:'Timezone',view:'View all',browser:'Times shown in your device timezone',
    note:'Football News uses ESPN public, undocumented endpoints. Dates and results may change.',
    stale:'If data looks outdated, try refreshing.',connectionHelp:'Check the integration logs and configuration, then reload this page or restart Home Assistant.',setupHelp:'No league is configured. Open Settings → Devices & services → Add integration → Football News.',logo:'Football News emblem',
  },
};
Object.assign(FN_WORDS.vi,{topYellowCards:'Thẻ vàng nhiều nhất',topRedCards:'Thẻ đỏ nhiều nhất',topRatings:'Điểm đánh giá cao nhất',topAppearances:'Số trận ra sân',topMinutes:'Số phút thi đấu',foundedYear:'Năm thành lập',homeStadium:'Sân nhà',clubOverview:'Thông tin câu lạc bộ',
  notProvided:'Chưa được nguồn cung cấp',playerPosition:'Vị trí',shirtNumber:'Số áo',firstTeam:'Đội hình',
  matchSummary:'Tóm tắt trận đấu',goalsLabel:'bàn thắng',teamInfo:'Thông tin đội bóng',location:'Địa phương',eventsUnavailable:'Chưa có diễn biến được công bố'});
Object.assign(FN_WORDS.en,{topYellowCards:'Most yellow cards',topRedCards:'Most red cards',topRatings:'Highest ratings',topAppearances:'Most appearances',topMinutes:'Most minutes played',foundedYear:'Founded',homeStadium:'Home ground',clubOverview:'Club profile',
  notProvided:'Not provided by the source',playerPosition:'Position',shirtNumber:'Shirt',firstTeam:'Squad',
  matchSummary:'Match summary',goalsLabel:'goals',teamInfo:'Team information',location:'Location',eventsUnavailable:'No match events published'});
Object.assign(FN_WORDS.vi,{"liveGoal":"B\u00c0N TH\u1eaeNG!","liveYellow":"TH\u1eba V\u00c0NG","liveRed":"TH\u1eba \u0110\u1ece","liveUnknown":"Ch\u01b0a r\u00f5 c\u1ea7u th\u1ee7","liveMinute":"Ph\u00fat","liveDetails":"Xem di\u1ec5n bi\u1ebfn","liveEventTeam":"\u0110\u1ed9i b\u00f3ng","liveUpdates":"Di\u1ec5n bi\u1ebfn tr\u1eadn Live"});
Object.assign(FN_WORDS.en,{"liveGoal":"GOAL!","liveYellow":"YELLOW CARD","liveRed":"RED CARD","liveUnknown":"Player not available","liveMinute":"Minute","liveDetails":"Match details","liveEventTeam":"Team","liveUpdates":"Live match events"});
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ts = s => {const n = Date.parse(s || ''); return Number.isFinite(n) ? n : 0;};
const alive = x => x && typeof x === 'object' ? x : {};
// The ESPN event feed may arrive oldest-first or newest-first. Always display
// the newest game minute first; 45+2 stays after 45 and before second-half 46.
function fnTimelineMinute(event) {
  if (event.kind === 'start') return -1;
  const minute = String(event.minute || '').trim();
  const match = minute.match(/(\d{1,3})(?:\s*\+\s*(\d{1,2}))?/);
  if (match) return Number(match[1]) + Number(match[2] || 0) / 100;
  const description = String(event.description || '').toLowerCase();
  if (/full.?time|match ends|end of match/.test(description)) return 130;
  if (/half.?time|first half ends/.test(description)) return 45.8;
  if (/second half begins|second half starts/.test(description)) return 45.7;
  return -1;
}
function fnTimelineNewestFirst(events) {
  return [...events].map((event,index)=>({event,index})).sort((a,b) =>
    fnTimelineMinute(b.event)-fnTimelineMinute(a.event) || b.index-a.index).map(x=>x.event);
}
// Never turn ESPN's generic D/M/F positions into a guessed CB/CDM/CF.
// Preserve precise match-day or roster codes when the upstream feed supplies them.
function fnPositionCode(position) {
  const raw = String(position || '').trim().toUpperCase();
  const compact = raw.replace(/[\s_–-]+/g,'');
  const aliases = {
    G:'GK',GOALKEEPER:'GK',KEEPER:'GK',
    D:'DF',DEFENDER:'DF',DEFENCE:'DF',DEFENSE:'DF',
    M:'MF',MIDFIELDER:'MF',MIDFIELD:'MF',
    F:'FW',FORWARD:'FW',ATTACKER:'FW',
    CENTERBACK:'CB',CENTREBACK:'CB',CENTRALDEFENDER:'CB',
    RIGHTBACK:'RB',LEFTBACK:'LB',
    RIGHTWINGBACK:'RWB',LEFTWINGBACK:'LWB',
    CENTREMIDFIELDER:'CM',CENTERMIDFIELDER:'CM',
    DEFENSIVEMIDFIELDER:'CDM',CENTRALDEFENSIVEMIDFIELDER:'CDM',
    ATTACKINGMIDFIELDER:'CAM',CENTRALATTACKINGMIDFIELDER:'CAM',
    CENTREFORWARD:'CF',CENTERFORWARD:'CF',STRIKER:'ST',
    LEFTWINGER:'LW',RIGHTWINGER:'RW',CMD:'CDM',
  };
  return aliases[compact] || (/^(GK|DF|CB|LB|RB|LWB|RWB|SW|MF|CM|CDM|CAM|LM|RM|DM|AM|FW|CF|ST|SS|LF|RF|LW|RW)$/.test(compact) ? compact : '');
}
function fnBestPosition(player, seasonRoster=[]) {
  const matchPosition=fnPositionCode(player?.position_abbr || player?.position);
  if (matchPosition && !['DF','MF','FW'].includes(matchPosition)) return matchPosition;
  const id=String(player?.id || '').trim();
  const fold=name=>String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const rosterPlayer=Array.isArray(seasonRoster)?seasonRoster.find(p=>
    (id && p.id && String(p.id)===id) || (p.name && fold(p.name)===fold(player?.name))):null;
  const detailed=fnPositionCode(rosterPlayer?.position_abbr || rosterPlayer?.position);
  return detailed && !['DF','MF','FW'].includes(detailed) ? detailed : matchPosition || detailed;
}
function fnPositionBadge(position, placeholder=false) {
  const code=fnPositionCode(position);
  if (!code && !placeholder) return '';
  const role = code==='GK' ? 'goalkeeper' :
    /^(CB|LB|RB|LWB|RWB|SW|DF)$/.test(code) ? 'defence' :
    /^(CM|CDM|CAM|LM|RM|DM|AM|MF)$/.test(code) ? 'midfield' :
    /^(CF|ST|SS|LF|RF|LW|RW|FW)$/.test(code) ? 'forward' : 'other';
  return `<span class="fn-position-badge fn-role-${role}" aria-label="${esc(code || 'Position unknown')}">${esc(code || '—')}</span>`;
}
function fnStatKey(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/[^a-z0-9]+/g,'');
}
// ESPN summary boxscore rows can arrive away-first. Never assume array order:
// select home/away using declared side, ID or fixture team name.
function fnMatchStatComparison(teams, fixture) {
  const rows=(Array.isArray(teams)?teams:[]).filter(t=>Array.isArray(t?.statistics) && t.statistics.length);
  const matched=new Set();
  const choose=(side,club)=>{
    const targetId=String(club?.id || '').trim();
    const targetName=fnStatKey(club?.name);
    const found=rows.find(row=>!matched.has(row) &&
      (String(row.home_away||row.homeAway||'').toLowerCase()===side ||
       (targetId && String(row.id||row.team_id||'')===targetId) ||
       (targetName && fnStatKey(row.name)===targetName)));
    if(found) matched.add(found);
    return found || null;
  };
  let home=choose('home',fixture?.home),away=choose('away',fixture?.away);
  // Legacy snapshots have no home/away metadata. Only use array order if no
  // fixture was found at all; otherwise leave ambiguous values unavailable.
  if(!fixture && rows.length===2) {home ||= rows[0];away ||= rows.find(t=>t!==home)||null;}
  const keys=new Map();
  for (const [side,team] of [['home',home],['away',away]]) {
    for(const item of team?.statistics||[]) {
      const key=fnStatKey(item.key || item.label);
      if (!key) continue;
      if (!keys.has(key)) keys.set(key,{label:item.label,home:'—',away:'—'});
      keys.get(key)[side]=String(item.value ?? '—');
    }
  }
  return {home,away,rows:[...keys.values()]};
}
function fnSeasonUnlisted(matchPlayers,seasonRoster) {
  // A truncated match sheet cannot prove that anybody is absent. Require a
  // credible 11+ substitutes before making a comparison with the club squad.
  const all = matchPlayers || [];
  const listed = all.filter(p=>p.status !== 'unlisted');
  const starters = listed.filter(p=>p.starter || p.status === 'starter');
  const bench = listed.filter(p=>!p.starter && p.status !== 'starter');
  const listedWithId = listed.filter(p=>String(p.id||'').trim());
  if (starters.length < 11 || bench.length < 1 || !Array.isArray(seasonRoster) ||
      !seasonRoster.length || listedWithId.length < listed.length * .75) return null;
  const ids = new Set(all.map(p=>String(p.id||'').trim()).filter(Boolean));
  const names = new Set(all.map(p=>String(p.name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase()).filter(Boolean));
  return seasonRoster.filter(p=>p && p.name &&
    !(p.id && ids.has(String(p.id))) &&
    !names.has(String(p.name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase())).slice(0,45);
}
const DEFAULT_DATA = {fixtures:[],standings:[],news:[],errors:[],updated_at:{},league:'—'};
const STYLE = `
:host{display:block;min-height:100vh;color:#fff3e9;font:500 14px/1.5 Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;--bg:#170b10;--panel:#26131b;--stroke:#66313b;--soft:#d9b7b0;--accent:#ffd24c;--red:#f34b4c}
*{box-sizing:border-box}button,a{font:inherit}button{cursor:pointer}a{color:var(--accent)}.app{min-height:100vh;background:radial-gradient(ellipse at 75% -15%,#5d1a27 0%,transparent 47%),radial-gradient(ellipse at -18% 42%,#3a1721 0%,transparent 45%),#170b10}
.shell{max-width:1450px;margin:auto;padding:24px 30px 56px;display:grid;grid-template-columns:210px minmax(0,1fr);gap:32px}
.aside{position:sticky;top:0;align-self:start;padding:15px 0}.brand{display:flex;align-items:center;gap:13px;margin:5px 0 36px;font-size:19px;font-weight:850;letter-spacing:-.6px}.brand img{width:45px;height:45px;border-radius:13px;box-shadow:0 7px 22px #ffb22b33}.brand b{color:var(--accent)}
.nav{display:flex;flex-direction:column;gap:8px}.nav button{width:100%;background:transparent;border:1px solid transparent;border-radius:13px;color:#e9c6bb;text-align:left;padding:12px 14px;font-weight:650;display:flex;gap:13px;align-items:center;transition:background .18s}.nav button:hover,.nav button.active{background:#511b29;color:#fff7e9;border-color:#9b3743}.nav button.active{box-shadow:inset 3px 0 var(--accent)}.nav .emoji{font-size:18px}
.source-note{color:#c99f9b;border-top:1px solid #59303b;padding-top:18px;margin-top:34px;font-size:12px}.main{min-width:0}.top{display:flex;gap:18px;align-items:center;justify-content:space-between;margin-bottom:22px}.eyebrow{text-transform:uppercase;letter-spacing:2.2px;color:#ffbf45;font-size:11px;font-weight:800}.top h1{margin:5px 0 0;font-weight:850;font-size:clamp(25px,3.1vw,38px);letter-spacing:-1.4px;line-height:1.2}.muted{color:var(--soft)}.top p{margin:8px 0 0}.actions{display:flex;align-items:center;gap:10px}.round,.refresh{border:1px solid #7d3745;border-radius:12px;background:#451b27;color:#fff4e6;padding:11px 15px;white-space:nowrap}.refresh:hover,.round:hover{border-color:var(--accent)}
.hero{border:1px solid #7a303e;border-radius:24px;padding:25px 28px;background:radial-gradient(circle at 84% 32%,#d73c4244 0,transparent 35%),linear-gradient(118deg,#5b1b29,#240f18 72%);position:relative;overflow:hidden;display:flex;justify-content:space-between;gap:20px;min-height:175px;box-shadow:0 22px 50px #0002}.hero:before{content:' ';position:absolute;width:280px;height:280px;border:1px solid #ffb94d44;border-radius:50%;right:120px;top:-140px;box-shadow:0 0 0 45px #ffd94912,0 0 0 85px #eb444409}.hero>*{position:relative}.hero h2{font-size:30px;margin:8px 0 9px;line-height:1.18;letter-spacing:-1px}.hero .league-pill{display:inline-flex;align-items:center;gap:8px;background:#ffcd441e;border:1px solid #ffbd4566;border-radius:30px;padding:5px 12px;color:#ffe791;font-size:12px;font-weight:800}.hero-icon{width:110px;height:110px;object-fit:cover;border-radius:25px;box-shadow:0 8px 55px #e94d5d55}
.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:20px 0 25px}.metric,.block{border:1px solid #61303a;background:linear-gradient(135deg,#371722,#250f1a);border-radius:19px}.metric{padding:17px 19px}.metric .num{font-size:31px;font-weight:850;letter-spacing:-1px;color:#fff5e6;display:block}.metric .key{color:#e0b9b0;font-weight:650}.metric .deco{float:right;font-size:22px;opacity:.75}
.block{padding:23px;margin-bottom:19px}.block h3{margin:0;font-size:20px;letter-spacing:-.5px}.blockhead{display:flex;align-items:center;justify-content:space-between;gap:15px;margin-bottom:19px}.blockhead button{border:0;background:transparent;color:var(--accent);font-weight:750}.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.match{border:1px solid #703744;background:#24121b;border-radius:15px;padding:15px}.matchhead{display:flex;align-items:center;justify-content:space-between;gap:15px;font-size:12px;color:#cfaaa5;margin-bottom:14px}.mark{display:inline-block;border-radius:7px;padding:3px 8px;background:#5b2b36;color:#fce0bd;font-size:11px;font-weight:850}.mark.live{color:#fff9e8;background:#da3144}.mark.post{color:#f0dbd1;background:#5c3542}.teams{display:flex;align-items:center;gap:10px}.teams .side{display:flex;align-items:center;flex:1;min-width:0;gap:9px}.teams .side:last-child{flex-direction:row-reverse;text-align:right}.teams img,.standing img{width:26px;height:26px;object-fit:contain}.teams span{font-weight:750;line-height:1.3}.score{font-size:22px;letter-spacing:-.5px;color:#fff5e9;font-weight:900;white-space:nowrap;margin:0 3px}.matchfoot{color:#cfaaa4;font-size:12px;margin-top:13px;display:flex;justify-content:space-between;gap:10px}.empty{border:1px dashed #80404a;padding:30px 16px;border-radius:14px;text-align:center;color:#cfaaa3}.news-card{display:block;background:#24121b;border:1px solid #64313b;padding:16px 18px;border-radius:13px;color:#fff1e5;text-decoration:none;margin:10px 0}.news-card:hover{border-color:#ffbf41}.news-card strong{display:block;font-size:15px;line-height:1.45}.news-card .snippet{display:block;color:#d5aea7;margin-top:6px}.news-card small{display:block;color:#ffce52;margin-top:11px}
.tablewrap{overflow-x:auto}table{width:100%;border-collapse:collapse;text-align:left;white-space:nowrap}th{font-size:11px;text-transform:uppercase;letter-spacing:.9px;color:#d7aaa6;border-bottom:1px solid #75404a;padding:12px 8px}td{border-bottom:1px solid #552b35;padding:12px 8px}td:last-child{font-weight:850;color:#ffd35b}.standing{display:flex;align-items:center;gap:9px;font-weight:700}.feedinfo{display:flex;align-items:center;flex-wrap:wrap;gap:10px;color:#cfa39d;font-size:12px;margin:13px 0}.dot{width:7px;height:7px;background:#ffbf3e;border-radius:50%;display:inline-block;box-shadow:0 0 9px #ffbf3e}.warn{color:#ffdb89;border:1px solid #a86a31;padding:12px;border-radius:12px;margin:12px 0;background:#6f3c152c}.notice{padding:19px;border-radius:13px;background:#3b1720;border:1px solid #813947}.footer{padding:10px 4px;color:#bf9998;font-size:12px}
.detail-btn{background:#5b202c;border:1px solid #9c3948;color:#ffe08a;border-radius:9px;font-weight:700;font-size:11px;padding:4px 9px;white-space:nowrap}.detail-btn:hover{border-color:#ffd250}
.modal-mask{position:fixed;inset:0;z-index:500;background:#0e070bc9;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(8px)}.modal-body{background:#2b131d;border:1px solid #984454;max-width:680px;width:100%;max-height:85vh;overflow:auto;padding:24px;border-radius:22px;box-shadow:0 30px 100px #0009}.modal-head{display:flex;justify-content:space-between;gap:15px}.modal-head h3{margin:0;font-size:22px}.modal-close{border:1px solid #884351;border-radius:10px;background:#4c1c29;color:#fff;padding:6px 12px}.timeline{border-left:2px solid #ffbd3b;margin:16px 0 16px 9px;padding-left:20px}.timeline p{padding:6px 0;border-bottom:1px solid #663742}.detail-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.detail-column{padding:12px;border:1px solid #7a303e;border-radius:12px}.detail-column h4{margin:3px 0 12px}.detail-column p{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #60333e;padding:5px 0}
@media(max-width:940px){.shell{display:block;padding:17px}.aside{position:static;padding:0}.brand{margin:0 0 14px}.nav{overflow-x:auto;flex-direction:row;margin-bottom:20px;padding-bottom:7px}.nav button{width:auto;white-space:nowrap}.source-note{display:none}.top h1{font-size:27px}}
@media(max-width:600px){.top{align-items:start}.top p{font-size:12px}.actions{margin-top:6px}.refresh{padding:9px 11px}.hero{padding:20px;min-height:140px}.hero-icon{width:72px;height:72px;border-radius:17px}.hero h2{font-size:22px}.metrics{gap:8px}.metric{padding:12px}.metric .num{font-size:24px}.tiles{grid-template-columns:1fr}.block{padding:16px}}
`;
/* The interface is an independent Football News implementation. */
Object.assign(FN_WORDS.vi, {
  clubs:'Câu lạc bộ của tôi', leaders:'Cầu thủ nổi bật',
  allLeagues:'Mọi giải đã cài', selectLeague:'Chọn giải để xem bảng xếp hạng hoặc cầu thủ',
  favourites:'Yêu thích', pinned:'Ưu tiên', unpin:'Bỏ ưu tiên', favouriteLimit:'Tối đa 5 CLB mỗi giải',
  squad:'Danh sách cầu thủ', standingsTitle:'Bảng xếp hạng', leaderCategory:'Hạng mục',
  official:'Trọng tài', weather:'Thời tiết', detailsClub:'Thông tin câu lạc bộ',
  league:'Giải đấu', noClubs:'Chưa chọn đội nào. Chạm nút Chọn đội yêu thích phía trên để xem danh sách đội và nhấn ☆.',
  sources:'Thông tin từ các giải đấu bạn đã cấu hình', dataUnavailable:'Nguồn chưa cung cấp dữ liệu này.',
  monthTitle:'Lịch theo tháng', monthLoad:'Xem tháng', monthSelected:'Chọn một giải trước khi tìm theo tháng',
  notifications:'Thông báo theo trận', sound:'Âm báo trong trình duyệt', soundOff:'Tắt âm báo',
  soundOn:'Bật âm báo', alertHint:'Đánh dấu trận để ưu tiên thông báo; nếu không đánh dấu, áp dụng bộ lọc chung.',
  quickSetup:'Thiết lập nhanh 6 giải phổ biến', setupTitle:'Chưa có giải đấu nào được kích hoạt',
  setupDetails:'Cài Football News từ Marketplace chưa đồng nghĩa với việc đã bật nguồn bóng đá. Nhấn nút bên dưới để thêm Premier League, LaLiga, Bundesliga, Serie A, Ligue 1 và Champions League. Bạn có thể thêm giải khác sau trong Thiết bị & dịch vụ.',
  setupRunning:'Đang tạo các nguồn dữ liệu trong Home Assistant…',
  setupCreated:'Đã thêm giải đấu. Đang lấy lịch, kết quả, bảng xếp hạng và tin tức từ ESPN; lần đầu có thể chưa hiện ngay.',
  setupFailed:'Không thể thiết lập tự động. Hãy thêm Football News tại Cài đặt → Thiết bị & dịch vụ.',
  setupLink:'Mở quản lý tích hợp', loadTeams:'Tải danh sách đội bóng', teamDirectory:'Danh sách đội bóng',
  teamError:'Không tải được danh sách đội bóng. Kiểm tra trạng thái nguồn dữ liệu của giải này.',
  chooseLeagueFirst:'Chọn giải đấu phía trên để xem danh sách đội và đánh dấu yêu thích.',
  noFixturesReason:'Chưa có trận đấu trong khoảng thời gian này. Bạn có thể xem lịch theo tháng hoặc chọn giải khác.',
  openSidebar:'Mở menu Home Assistant', chooseClub:'Chọn đội yêu thích', searchTeam:'Tìm tên đội bóng…',
  inactiveLeagues:'Giải đấu đã được thêm nhưng chưa tải xong hoặc không khởi tạo được', repairLeagues:'Tải lại các giải đấu',
  reloadCompleted:'Đã yêu cầu tải lại cấu hình. Đang kiểm tra các nguồn dữ liệu.',
  loadStatus:'Trạng thái cấu hình', statusPending:'Đang khởi tạo', statusReady:'Đã nạp',
});
Object.assign(FN_WORDS.en, {
  clubs:'My Clubs', leaders:'Player leaders',
  allLeagues:'All configured leagues', selectLeague:'Select a league to view standings or leaders',
  favourites:'Favourites', pinned:'Pinned', unpin:'Unpin', favouriteLimit:'Up to 5 clubs per competition',
  squad:'Squad', standingsTitle:'Standings', leaderCategory:'Category',
  official:'Referee', weather:'Weather', detailsClub:'Club details', league:'Competition',
  noClubs:'No clubs yet. Tap Choose favourite club above, select a league and star a team.',
  sources:'Data from your configured leagues', dataUnavailable:'This data is not available from the provider.',
  monthTitle:'Monthly fixtures', monthLoad:'Load month', monthSelected:'Select a league before loading a month',
  notifications:'Match alerts', sound:'Browser sound', soundOff:'Sound off', soundOn:'Sound on',
  alertHint:'Star matches for targeted alerts; with no starred matches, use the general filter.',
  quickSetup:'Set up 6 popular competitions', setupTitle:'No competitions are configured',
  setupDetails:'Marketplace installation does not activate football data by itself. Set up Premier League, LaLiga, Bundesliga, Serie A, Ligue 1 and Champions League with one click. You can add more leagues later.',
  setupRunning:'Creating Home Assistant entries…',setupCreated:'Competitions created. Loading ESPN data in the background.',
  setupFailed:'Automatic configuration failed. Add Football News from Settings → Devices & services.',
  setupLink:'Manage integrations',loadTeams:'Load team directory',teamDirectory:'Team directory',
  teamError:'Could not load the team directory. Check the source status for this league.',
  chooseLeagueFirst:'Select a competition above to browse and favourite clubs.',
  noFixturesReason:'No matches in this window. Browse a month or choose another league.',
  openSidebar:'Open Home Assistant menu', chooseClub:'Choose favourite club', searchTeam:'Search teams…',
  inactiveLeagues:'Configured leagues are not yet initialized', repairLeagues:'Reload competitions',
  reloadCompleted:'Requested an integration reload. Checking data sources.',
  loadStatus:'Entry status', statusPending:'Starting', statusReady:'Loaded',
});
const MORE_STYLE = `
.league-bar{display:flex;align-items:center;gap:8px;overflow-x:auto;padding:3px 0 17px;scrollbar-width:thin}
.league-chip{white-space:nowrap;background:#351720;color:#f5ddc9;border:1px solid #79404a;border-radius:25px;padding:8px 13px;font-size:12px;font-weight:750}
.league-chip.selected{background:#9d2735;border-color:#ffcf49;color:#fff}.league-chip:hover{border-color:#ffe082}
.fav{background:transparent;color:#e1b2a9;border:0;padding:4px;line-height:1;font-size:18px}
.fav.on{color:#ffd34e}.match .side .fav{flex:none}.match .side span{min-width:0}
.matchhead .mini{display:flex;align-items:center;gap:7px}.minor{font-size:11px;color:#dfaa9e}
.club-row{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #65303b;flex-wrap:wrap}
.club-row strong{flex:1;min-width:120px}.tiny{font-size:12px;color:#dfbfb4}.club-row button{border-radius:8px;background:#552231;border:1px solid #a24855;color:#ffe294;padding:7px 10px}
.stats-tile b{display:block;color:#ffd356;font-size:20px}.stats-tile span{font-size:12px;color:#dfb7aa}
.leader-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px}
.leader-list p{padding:11px 14px;border:1px solid #6d3540;border-radius:12px;margin:0;background:#2a141f}
.mini-info{display:inline-flex;gap:7px;align-items:center;font-size:12px;color:#e1b9ac}
.modal-body .squad{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:7px;margin:13px 0}
.modal-body .squad p{margin:0;border-bottom:1px solid #613440;padding:8px}
.member-id{font-size:11px;opacity:.65}
.setup-guide{padding:20px;border-radius:16px;background:linear-gradient(135deg,#4b2025,#2d121c);border:1px solid #d49149;margin:15px 0 20px}.setup-guide h3{margin:0 0 8px;color:#ffd16e;font-size:21px}.setup-guide p{margin:8px 0 15px;line-height:1.6}.setup-action{background:#ffd04d;border:1px solid #ffe59b;border-radius:12px;color:#401019;font-size:14px;font-weight:850;padding:12px 17px;cursor:pointer}.setup-action:disabled{opacity:.65;cursor:wait}.setup-anchor{color:#ffd985;display:inline-block;margin:8px 0 8px 14px;font-size:13px;text-decoration:underline}.team-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:9px;margin-top:12px}.team-entry{display:flex;align-items:center;gap:9px;padding:11px;background:#2d131d;border:1px solid #6b3640;border-radius:11px}.team-entry img{width:26px;height:26px;object-fit:contain}.team-entry strong{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}.team-entry button{border:0;background:transparent;color:#ffd34e;font-size:22px;cursor:pointer}.team-controls{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.ha-toolbar{display:flex;align-items:center;gap:9px;position:sticky;top:0;z-index:60;background:#280e1bf2;backdrop-filter:blur(12px);padding:10px 16px;border-bottom:1px solid #7a3545;min-height:52px}
.ha-toolbar button{display:inline-flex;align-items:center;gap:7px;border:1px solid #85404c;background:#4c1b2b;color:#fff2e5;text-decoration:none;padding:8px 12px;border-radius:10px;font-weight:750}
.ha-toolbar .menu-button{font-size:20px;min-width:42px;justify-content:center}.ha-toolbar strong{margin-left:auto;color:#ffd34e;white-space:nowrap}
.fav-launch{margin:10px 0 18px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}.fav-launch button{background:#a42a3b;border:1px solid #ffd450;color:#fff9ef;padding:12px 18px;border-radius:12px;font-weight:800}.fav-launch small{color:#e6c2bc}
.team-search{width:100%;padding:11px;margin:4px 0 12px;background:#230e16;border:1px solid #a05a64;border-radius:10px;color:#fff}.team-entry[hidden]{display:none}
.config-status{margin:14px 0}.config-status p{margin:6px 0;font-size:13px;color:#ffe29b}
@media(max-width:600px){.league-bar{margin-right:-18px}.top{flex-wrap:wrap}.stats-grid{grid-template-columns:repeat(2,1fr)}}
`;

Object.assign(FN_WORDS.vi,{viewLabel:'Nội dung',leagueLabel:'Giải đấu',favouriteSaved:'Đã lưu đội yêu thích',favouriteRemoved:'Đã bỏ đội yêu thích',favouriteError:'Không thể lưu đội yêu thích'});
Object.assign(FN_WORDS.en,{viewLabel:'Section',leagueLabel:'Competition',favouriteSaved:'Favourite saved',favouriteRemoved:'Favourite removed',favouriteError:'Could not save favourite'});
Object.assign(FN_WORDS.vi, {
  nextFixture:'Trận tiếp theo', topFour:'Bảng xếp hạng', latestResult:'Kết quả mới nhất',
  recentForm:'Phong độ gần đây', topScorer:'Vua phá lưới', topAssists:'Kiến tạo hàng đầu',
  nextThree:'Lịch thi đấu', fullTable:'Bảng đầy đủ', fullFixtures:'Lịch đầy đủ',
  fullResults:'Mọi kết quả', fullPlayers:'Danh sách cầu thủ', noMonthFixtures:'Tháng này chưa có trận được công bố.',
  monthAllHint:'Xem lịch theo tháng của các giải đang hoạt động.', playerGoals:'bàn thắng',
  playerAssists:'kiến tạo', showMore:'Xem thêm trận', gf:'BT', ga:'BB', lookupError:'Không tải được lịch tháng. Kiểm tra log ESPN và nguồn dự phòng rồi thử lại.',
  formWin:'Thắng',formDraw:'Hòa',formLoss:'Thua', monthPartErrors:'Một số giải không cập nhật được lịch tháng',
});
Object.assign(FN_WORDS.en, {
  nextFixture:'Next match',topFour:'Standings',latestResult:'Latest result',
  recentForm:'Recent form',topScorer:'Top scorer',topAssists:'Top assists',
  nextThree:'Fixtures',fullTable:'Full table',fullFixtures:'Full fixtures',
  fullResults:'All results',fullPlayers:'All players',noMonthFixtures:'No fixtures announced for this month.',
  monthAllHint:'Monthly matches from active competitions.',showMore:'Load more matches',gf:'GF',ga:'GA',playerGoals:'goals',playerAssists:'assists',
  lookupError:'Could not retrieve the monthly calendar. Check ESPN and fallback diagnostics.',
  formWin:'Win',formDraw:'Draw',formLoss:'Loss',monthPartErrors:'Some leagues could not be updated',
});
const PREVIEW_STYLE = `
.month-controls{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 16px}.month-controls .fn-select{flex:1 1 170px;max-width:260px}.month-controls button{flex:0 0 auto}.month-more{text-align:center;margin:12px 0}
.overview-previews{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-bottom:18px}
.overview-previews .block{margin:0;min-width:0;display:flex;flex-direction:column}
.overview-previews .blockhead{align-items:center;min-width:0}
.overview-previews .blockhead h3{font-size:clamp(15px,1.7vw,18px);line-height:1.3;min-width:0}
.overview-previews .blockhead button{flex:0 0 auto;color:var(--fn-gold);font-size:12px;padding:4px}
.overview-previews .blockhead{margin-bottom:14px}
.preview-fixture{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center;text-align:center;min-width:0}
.preview-team{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0}
.preview-team img{width:52px;height:52px;object-fit:contain;max-width:100%}
.preview-team span{font-weight:730;line-height:1.35;overflow-wrap:anywhere;font-size:13px}
.preview-center{display:flex;flex-direction:column;gap:7px;align-items:center;min-width:0}
.preview-score{font-size:clamp(17px,3vw,25px);font-weight:900;white-space:nowrap}
.preview-vs{color:var(--fn-gold);font-weight:900}
.preview-date{font-size:11px;color:var(--fn-muted);text-align:center;line-height:1.35}
.preview-mini-table{width:100%;border-collapse:collapse;table-layout:fixed;white-space:normal}
.preview-mini-table tr:last-child td{border-bottom:0}
.preview-mini-table td{padding:8px 3px;font-size:13px;min-width:0;overflow-wrap:anywhere}
.preview-mini-table td:first-child{width:26px;color:var(--fn-muted)}
.preview-mini-table td:last-child{width:35px;text-align:right;color:var(--fn-text);font-weight:850}
.preview-mini-table .preview-club{display:flex;align-items:center;gap:7px;min-width:0}
.preview-club img{width:24px;height:24px;object-fit:contain;flex-shrink:0}
.preview-club span{min-width:0;overflow-wrap:anywhere;color:var(--fn-text)}
.preview-mini-game{display:grid;grid-template-columns:minmax(0,1fr) 26px minmax(0,1fr);gap:8px;align-items:center;padding:9px 0;border-bottom:1px solid var(--fn-border);font-weight:700;font-size:13px}
.preview-mini-game:last-child{border-bottom:0}
.preview-mini-game .preview-match-club{min-width:0;display:flex;align-items:center;gap:6px;overflow-wrap:anywhere}
.preview-mini-game .preview-match-club:last-child{flex-direction:row-reverse;text-align:right}
.preview-mini-game img{width:24px;height:24px;object-fit:contain;flex:0 0 24px}
.preview-mini-game .preview-vs{text-align:center;color:var(--fn-gold)}
.preview-mini-game small{grid-column:1/-1;color:var(--fn-muted);font-weight:500;margin-top:-3px}
.form-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.form-token{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;font-weight:900;background:var(--fn-border);color:var(--fn-text)}
.form-token.W{background:var(--success-color,#237744);color:#fff}
.form-token.L{background:var(--error-color,#aa273c);color:#fff}
.form-token.D{background:var(--fn-border);color:var(--fn-text)}
.preview-player{display:flex;gap:12px;align-items:center;min-width:0}
.preview-player img{width:52px;height:52px;object-fit:cover;border-radius:50%;background:var(--fn-border);flex-shrink:0}
.preview-player div{min-width:0;overflow-wrap:anywhere}
.preview-player strong{font-size:16px}
.preview-player .stat-value{color:var(--fn-gold);font-size:20px;font-weight:900}
.leader-section{margin:15px 0;padding:15px;border:1px solid var(--fn-border);border-radius:16px;background:var(--fn-card);min-width:0}
.leader-section h4{display:flex;flex-direction:column;gap:3px;margin:0 0 8px;color:var(--fn-text);font-size:18px}
.leader-section h4 small{font-size:11px;font-weight:500;color:var(--fn-muted)}
.leader-entry{display:grid;grid-template-columns:24px 38px minmax(0,1fr) minmax(26px,auto);align-items:center;gap:8px;padding:11px 0;border-bottom:1px solid var(--fn-border);min-width:0}
.leader-entry:last-child{border-bottom:0}
.leader-rank{color:var(--fn-muted);font-weight:850;text-align:center}
.leader-entry .player-avatar{width:38px;height:38px;object-fit:cover;border-radius:50%;background:var(--fn-border);display:grid;place-items:center;overflow:hidden;color:var(--fn-gold);font-size:19px}
.leader-entry .player-avatar img{width:100%;height:100%;object-fit:cover}
.leader-entry .player-info{min-width:0}
.leader-entry strong{display:block;overflow-wrap:anywhere;font-size:13px;line-height:1.35}.leader-entry small{display:block;color:var(--fn-muted);font-size:11px;line-height:1.35;overflow-wrap:anywhere}
.leader-entry .value{font-size:17px;color:var(--fn-gold);font-weight:900;text-align:right;font-variant-numeric:tabular-nums}
@media(max-width:340px){.leader-section{padding:11px}.leader-entry{grid-template-columns:18px 32px minmax(0,1fr) 34px;gap:5px}.leader-entry .player-avatar{width:32px;height:32px}}
@media(max-width:720px){.overview-previews{grid-template-columns:minmax(0,1fr)}.preview-team img{width:48px;height:48px}}
@media(max-width:340px){.preview-team img{width:37px;height:37px}.preview-team span{font-size:11px}.preview-score{font-size:17px}}
`;
const VIEW_KEYS = ['overview','live','fixtures','results','table','leaders','clubs','news','settings'];
const VIEW_ICONS = {overview:'⌂', live:'⚡',fixtures:'🗓',results:'🏁',table:'🏆',leaders:'🥇',clubs:'⭐',news:'📰',settings:'⚙'};
// Football data, statistics, favourites and per-account appearance are read
// from Home Assistant (WebSocket + HA Store), never from a browser cache.
const LEADER_TTL_MS = 6 * 60 * 60 * 1000;
const UI_V8_STYLE = `
:host{--fn-bg:var(--primary-background-color,#170b10);--fn-card:var(--card-background-color,#26131b);--fn-text:var(--primary-text-color,#fff3e9);--fn-muted:var(--secondary-text-color,#d9b7b0);--fn-border:var(--divider-color,#66313b);--fn-gold:#e6ac20;--fn-red:#ae2439;color:var(--fn-text);}
.app{background:var(--fn-bg);color:var(--fn-text)}
.shell{display:block;max-width:1280px;padding:18px 24px 60px}
.ha-toolbar{background:var(--fn-card);border-bottom:1px solid var(--fn-border);gap:10px}
.ha-toolbar button{color:var(--fn-text);background:var(--fn-card);border:1px solid var(--fn-border)}
.ha-toolbar strong{color:var(--fn-text);font-size:15px;min-width:0;overflow:hidden;text-overflow:ellipsis}
.ha-toolbar .refresh-icon{margin-left:auto;min-width:44px;min-height:42px;font-size:22px;line-height:1;display:inline-flex;align-items:center;justify-content:center;padding:6px}
.ha-toolbar .refresh-icon:disabled{opacity:.5}
.ha-toolbar .toolbar-logo{width:28px;height:28px;border-radius:8px}
.view-controls{display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap}
.select-group{flex:1 1 230px;min-width:0;display:flex;flex-direction:column;gap:5px}
.select-group label{font-size:12px;color:var(--fn-muted);font-weight:700}
.fn-select{width:100%;min-width:0;appearance:auto;-webkit-appearance:menulist;padding:12px 14px;border-radius:12px;border:1px solid var(--fn-border);background:var(--fn-card);color:var(--fn-text);font-size:15px;font-weight:650;color-scheme:normal;}
.fn-select option{background:var(--fn-card);color:var(--fn-text)}
.fn-select:focus-visible,.ha-toolbar button:focus-visible{outline:2px solid var(--primary-color,#f2b725);outline-offset:2px}
.metric,.block,.match,.news-card,.team-entry,.leader-list p,.modal-body{background:var(--fn-card);border:1px solid var(--fn-border);color:var(--fn-text)}
.metric .num,.score,.news-card{color:var(--fn-text)}
.metric .key,.matchhead,.matchfoot,.muted,.tiny,.news-card .snippet,.feedinfo,.empty{color:var(--fn-muted)}
.block h3,.standing,.team-entry strong{color:var(--fn-text)}
.team-search{background:var(--fn-card);color:var(--fn-text);border:1px solid var(--fn-border)}
.modal-body,.modal-close{color:var(--fn-text)}
.modal-close,.club-row button,.detail-btn{background:var(--fn-card);color:var(--fn-text);border:1px solid var(--fn-border)}
.fav-launch button{border:1px solid var(--fn-gold);background:var(--fn-red);color:#fff}
.fav-launch{margin-top:0}
.metrics{margin-top:0}
.notice,.warn,.setup-guide{color:var(--fn-text);background:var(--fn-card);border-color:var(--fn-border)}
.notice a,.warn strong,.blockhead button{color:var(--fn-red)}
.warn[role=alert]{border-left:4px solid var(--error-color,#d93035)}
.setup-guide h3{color:var(--fn-text)}
.quiet{color:var(--fn-muted);padding:12px 0}
.save-status{display:flex;gap:7px;align-items:center;border-radius:9px;padding:10px 14px;margin:10px 0;background:var(--fn-card);border:1px solid var(--fn-border);color:var(--fn-text)}
.save-status.error{border-left:4px solid var(--error-color,#d93035)}
.save-status.success{border-left:4px solid var(--success-color,#2e8b57)}
.team-entry button[disabled],.club-row button[disabled]{opacity:.5;cursor:wait}
/* Responsive overflow safety for narrow HA mobile and split-screen layouts. */
:host,.app,.shell,.main,.block,.tiles,.match,.matchhead,.teams,.matchfoot{min-width:0;max-width:100%}
.block,.match{overflow:hidden}
.tiles{grid-template-columns:repeat(2,minmax(0,1fr));width:100%}
.matchhead{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:8px}
.matchhead>span{min-width:0;overflow-wrap:anywhere;line-height:1.45}
.matchhead .mini{min-width:0;display:flex;align-items:center;gap:4px}
.teams{display:grid;grid-template-columns:minmax(0,1fr) max-content minmax(0,1fr);align-items:start;gap:7px;width:100%}
.teams .side,.teams .side:last-child{display:flex;flex-direction:column;flex:initial;align-items:flex-start;min-width:0;gap:5px;max-width:100%;text-align:left}
.teams .side:last-child{align-items:flex-end;text-align:right}
.teams .team-identity{display:flex;align-items:center;gap:6px;min-width:0;width:100%}
.teams .side:last-child .team-identity{flex-direction:row-reverse}
.teams .team-identity img{display:block;width:25px;height:25px;flex:0 0 25px;object-fit:contain}
.teams .team-identity span{min-width:0;max-width:100%;overflow-wrap:anywhere;word-break:normal;hyphens:auto;font-weight:750;line-height:1.35}
.teams .side .fav{align-self:flex-start;flex:0 0 auto;min-width:30px;min-height:30px;padding:3px}
.teams .side:last-child .fav{align-self:flex-end}
.teams .score{display:block;align-self:center;font-size:clamp(18px,2.2vw,24px);margin:0;white-space:nowrap;text-align:center}
.matchfoot{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;overflow-wrap:anywhere}
.matchfoot>span{min-width:0;flex:0 1 auto}
.matchfoot .detail-btn{margin-left:auto;flex:0 0 auto}
.news-card,.news-card strong,.notice,.warn,.quiet,.club-row strong,.team-entry strong,.leader-list{overflow-wrap:anywhere;min-width:0}
.tablewrap{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
.modal-mask,.modal-body{max-width:100%;min-width:0}
.snapshot-notice{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 13px;border-radius:10px;background:var(--fn-card);color:var(--fn-muted);border:1px solid var(--fn-border);border-left:3px solid var(--fn-gold);margin:0 0 14px}
@media(max-width:650px){.tiles{grid-template-columns:minmax(0,1fr)}.match{padding:12px}.teams{gap:6px}.matchhead{font-size:11px}.teams .score{font-size:clamp(18px,5vw,24px)}.block{padding:13px}
.teams .side,.teams .side:last-child{align-items:center;text-align:center}
.teams .team-identity,.teams .side:last-child .team-identity{flex-direction:column;justify-content:start;text-align:center;gap:5px}
.teams .team-identity span{text-align:center;width:100%;font-size:12px}
.teams .side .fav,.teams .side:last-child .fav{align-self:center}
}
@media(max-width:360px){.teams .team-identity{flex-wrap:wrap;gap:3px}.teams .team-identity img{width:22px;height:22px;flex-basis:22px}.teams .score{font-size:18px}.matchfoot{font-size:11px}}
@media(max-width:600px){.shell{padding:14px 14px 35px}.view-controls{gap:10px}.select-group{flex-basis:100%}.ha-toolbar{padding:8px 10px}.ha-toolbar strong{font-size:13px}.metrics{gap:8px}.block{padding:14px}}
`;

const ROUND_TOTALS = Object.freeze({'eng.1':38,'esp.1':38,'ita.1':38,'ger.1':34,'fra.1':34,'ned.1':34});
const V13_STYLE = `
.fixture-search-wrap{position:relative;min-width:0}
.fixture-autocomplete{display:flex;flex-direction:column;position:absolute;left:0;right:0;top:calc(100% - 5px);z-index:30;max-height:240px;overflow-y:auto;background:var(--fn-card,#242124);color:var(--fn-text,#fafafa);border:1px solid var(--fn-border,#555);border-radius:0 0 12px 12px;box-shadow:0 18px 35px #0008}
.fixture-autocomplete[hidden]{display:none}
.fixture-autocomplete button{color:inherit;background:transparent;text-align:left;border:0;border-bottom:1px solid var(--fn-border,#555);padding:12px 14px;min-height:44px;font-size:15px}
.fixture-autocomplete button:hover,.fixture-autocomplete button:focus-visible{background:var(--primary-color,#bd3049);color:#fff}
.round-navigation strong{min-width:0;flex:1;line-height:1.45;overflow-wrap:anywhere}
.standing-zone.champion{background:linear-gradient(90deg,#cfa33c27,transparent 70%);box-shadow:inset 4px 0 #e2b64b}
.standing-zone.champions{background:linear-gradient(90deg,#2376db20,transparent 70%);box-shadow:inset 4px 0 #398ae8}
.standing-zone.playoff{background:linear-gradient(90deg,#e7a53422,transparent 70%);box-shadow:inset 4px 0 #dca63c}
.standing-zone.relegation{background:linear-gradient(90deg,#eb454525,transparent 70%);box-shadow:inset 4px 0 #e64d57}
.standing-zone.champion td:first-child{color:#f3c954}
.standing-legend{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;margin:16px 0 8px;font-size:12px;color:var(--fn-muted)}
.standing-legend span{display:flex;align-items:center;gap:6px}
.zone-dot{display:inline-block;width:10px;height:10px;border-radius:3px}
.zone-dot.champion{background:#e2b64b}.zone-dot.champions{background:#398ae8}.zone-dot.playoff{background:#dca63c}.zone-dot.relegation{background:#e64d57}
.standings-disclaimer{font-size:12px;color:var(--fn-muted);line-height:1.5;margin:8px 0 0}
`;

/* Five manually selectable looks, plus automatic league matching. No fetches. */
const FN_STYLE_IDS = ['auto','premier','laliga','bundesliga','champions','seriea'];
const FN_LEAGUE_STYLES = Object.freeze({
  'eng.1': 'premier', 'esp.1': 'laliga', 'ger.1': 'bundesliga',
  'uefa.champions': 'champions', 'ita.1': 'seriea',
  'fra.1':'champions','uefa.europa':'laliga','uefa.europa.conf':'seriea',
  'eng.2':'premier','eng.3':'premier','eng.4':'premier','eng.fa':'laliga','eng.league_cup':'premier',
  'ned.1':'seriea','por.1':'laliga','sco.1':'premier','sco.2':'premier',
  'usa.1':'champions','irl.1':'seriea','wal.1':'premier',
  'mex.1':'laliga','bra.1':'bundesliga','arg.1':'laliga',
  'uefa.nations':'champions','fifa.world':'champions',
});
const FN_LEAGUE_LOGOS = Object.freeze({
  "eng.1": "https://a.espncdn.com/i/leaguelogos/soccer/500/23.png",
  "eng.2": "https://a.espncdn.com/i/leaguelogos/soccer/500/24.png",
  "eng.league_cup": "https://a.espncdn.com/i/leaguelogos/soccer/500/41.png",
  "esp.1": "https://a.espncdn.com/i/leaguelogos/soccer/500/15.png",
  "ita.1": "https://a.espncdn.com/i/leaguelogos/soccer/500/12.png",
  "fra.1": "https://a.espncdn.com/i/leaguelogos/soccer/500/9.png",
  "por.1": "https://a.espncdn.com/i/leaguelogos/soccer/500/14.png",
  "usa.1": "https://a.espncdn.com/i/leaguelogos/soccer/500/19.png",
  "mex.1": "https://a.espncdn.com/i/leaguelogos/soccer/500/22.png",
  "arg.1": "https://a.espncdn.com/i/leaguelogos/soccer/500/1.png",
  "fifa.world": "https://a.espncdn.com/i/leaguelogos/soccer/500/4.png",
  "uefa.europa": "https://a.espncdn.com/i/leaguelogos/soccer/500/2310.png",
  "uefa.champions": "https://a.espncdn.com/i/leaguelogos/soccer/500/2.png"
});
// Prefer official ESPN league metadata included in the existing scoreboard snapshot.
// Static URLs below are independently verified ESPN CDN league marks, not abbreviations.
function fnLeagueLogo(code, fromESPN = '') {
  if (typeof fromESPN === 'string' &&
      /^https:\/\/a\.espncdn\.com\/i\/leaguelogos\/soccer\/500(?:-dark)?\/\d+\.png(?:\?.*)?$/.test(fromESPN)) {
    return fromESPN;
  }
  return FN_LEAGUE_LOGOS[code] || '';
}
// Club crests are reused from the already loaded ESPN league, standings or match
// feeds. Do not request a fresh endpoint merely to draw a player leaderboard.
// Only known image CDNs and the reviewed public team-artwork catalog.
// URL construction from arbitrary team names is intentionally forbidden.
function fnESPNTeamLogo(raw) {
  if (typeof raw !== 'string' || !raw || raw.length > 900) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port || parsed.search || parsed.hash) return '';
    const host = parsed.hostname.toLowerCase(), path = parsed.pathname;
    if (host === 'espncdn.com' || host.endsWith('.espncdn.com'))
      return /^\/i\/teamlogos\/soccer\/(?:500|500-dark|600|500w|500h)\/\d+\.png$/.test(path)?parsed.href:'';
    if (host === 'raw.githubusercontent.com') {
      if(path.startsWith('/frertommy/team-logos/main/MSI2026/') &&
         path.endsWith('_small_square.png')) return parsed.href;
      const decoded=decodeURIComponent(path);
      if(/^\/JoseArroyave\/football-logos\/(?:main|refs\/heads\/main)\/logos\/[a-z-]{2,30}\/[^/]{1,130}\.svg$/.test(decoded) &&
         !decoded.includes('..') && !decoded.includes('\\'))return parsed.href;
      return '';
    }
    if (['www.thesportsdb.com','thesportsdb.com','r2.thesportsdb.com'].includes(host))
      return /^\/images\/media\/team\/(?:badge|logo)\/[A-Za-z0-9_-]{5,120}\.(?:png|jpg|webp)$/.test(path)?parsed.href:'';
    return '';
  } catch { return ''; }
}
function fnTeamNameKey(value) {
  const aliases = {'man utd':'manchester united','man city':'manchester city',
    'nottm forest':'nottingham forest','spurs':'tottenham hotspur',
    'inter milan':'internazionale','inter':'internazionale',
    'brighton and hove albion':'brighton hove albion',
    'man united':'manchester united','manchester utd':'manchester united',
    'newcastle':'newcastle united','nottm forest':'nottingham forest',
    'bayern munchen':'bayern munich','bayern munich':'bayern munich',
    'b dortmund':'borussia dortmund',
    'borussia monchengladbach':'monchengladbach',
    'rb leipzig':'leipzig','leipzig':'leipzig',
    'paris':'paris saint germain','psg':'paris saint germain',
    'barca':'barcelona','fc barcelona':'barcelona',
    'atleti':'atletico madrid','atletico de madrid':'atletico madrid',
    'racing club':'racing santander','r racing club':'racing santander',
    'losc lille':'lille','rc lens':'lens','rc strasbourg alsace':'strasbourg',
    'rc strasbourg':'strasbourg','estac troyes':'troyes',
    'angers sco':'angers','as monaco':'monaco','fc lorient':'lorient',
    'cheltenham town':'cheltenham','barrow afc':'barrow',
    'havre athletic club':'le havre','le havre ac':'le havre',
    'viking fk':'viking','ajax amsterdam':'ajax',
    'as roma':'roma','sporting clube de portugal':'sporting cp',
    'sporting lisbon':'sporting cp','wimborne town':'wimborne',
    'brighton and hove albion':'brighton hove albion'};
  const key=String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/^(?:afc|fc|sc|ac|cf) /,'').replace(/ (?:afc|fc|sc|ac|cf|fk)$/,'')
    .replace(/\s+/g,' ');
  return aliases[key] || key;
}
const FN_NEUTRAL_CLUB_SVG = `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M24 3 41 9v15c0 10-6 16-17 21C13 40 7 34 7 24V9L24 3Z" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="m24 13 3.3 6.7 7.5 1.1-5.4 5.3 1.3 7.5-6.7-3.5-6.7 3.5 1.3-7.5-5.4-5.3 7.5-1.1z" fill="currentColor" opacity=".6"/></svg>`;

const FN_NEUTRAL_LEAGUE_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" stroke-width="3"/><path d="m32 17 10 7-4 13H26l-4-13zM17 25l-9 7 6 12 13 2M47 25l9 7-6 12-13 2M26 37l-7 14m19-14 7 14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="m32 17 10 7-4 13H26l-4-13z" fill="currentColor" opacity=".88"/></svg>`;

const FN_LEAGUE_BRANDS = Object.freeze({
  'eng.1':{motto:'ENGLAND • PREMIER LEAGUE'},
  'esp.1':{motto:'SPAIN • LALIGA'},
  'ger.1':{motto:'GERMANY • BUNDESLIGA'},
  'uefa.champions':{motto:'EUROPE • CHAMPIONS LEAGUE'},
  'ita.1':{motto:'ITALY • SERIE A'},
  'fra.1':{motto:'FRANCE • LIGUE 1'},
});
const FN_COMPACT_STYLE_LABELS = Object.freeze({auto:'Auto',premier:'Elite',laliga:'Arena',bundesliga:'Power',champions:'Royal',seriea:'Italian'});
const FN_THEME_LABELS = Object.freeze({
  vi:{auto:'Tự động theo giải',premier:'Stadium Elite · Tím',laliga:'Dynamic Arena · Đỏ',bundesliga:'Matchday Power · Đỏ',champions:'Royal Night · Xanh',seriea:'Italian Premium · Lam'},
  en:{auto:'Automatic by league',premier:'Stadium Elite · Purple',laliga:'Dynamic Arena · Red',bundesliga:'Matchday Power · Red',champions:'Royal Night · Blue',seriea:'Italian Premium · Azure'},
});

const FN_V23_DESIGN_STYLES = "\n/* Football News Stadium Editions 2026.11.13.3 — CSS-only + tiny local SVG.\n   Every competition shares a single efficient layout; only custom properties\n   change when switching leagues. Browser never contacts ESPN for a skin. */\n.app{--skin-primary:#a855f7;--skin-secondary:#2861e8;--skin-highlight:#f0c6ff;\n  --skin-faint:rgba(168,85,247,.13);--skin-border:rgba(168,85,247,.46);--skin-glow:rgba(143,49,242,.2);\n  --skin-gradient:linear-gradient(112deg,#260b56 0%,#140d31 45%,#092455 100%);\n  isolation:isolate;}\n.app[data-fn-theme=\"premier\"]{--skin-primary:#aa58f2;--skin-secondary:#2369e6;--skin-highlight:#f0ccff;--skin-faint:rgba(168,85,247,.13);--skin-border:rgba(168,85,247,.52);--skin-glow:rgba(140,56,245,.19);--skin-gradient:linear-gradient(110deg,#250855,#1e0d42 44%,#051e4a)}\n.app[data-fn-theme=\"laliga\"]{--skin-primary:#ed4457;--skin-secondary:#d92c29;--skin-highlight:#ffe6d2;--skin-faint:rgba(246,68,85,.11);--skin-border:rgba(230,60,68,.52);--skin-glow:rgba(235,30,45,.16);--skin-gradient:linear-gradient(110deg,#5a101f,#2d0c16 48%,#111b2b)}\n.app[data-fn-theme=\"bundesliga\"]{--skin-primary:#f24544;--skin-secondary:#fa542a;--skin-highlight:#ffe6d8;--skin-faint:rgba(255,65,48,.11);--skin-border:rgba(251,67,52,.53);--skin-glow:rgba(240,40,30,.18);--skin-gradient:linear-gradient(110deg,#610a14,#2b0c14 50%,#16131e)}\n.app[data-fn-theme=\"champions\"]{--skin-primary:#438bff;--skin-secondary:#14c9f0;--skin-highlight:#e5f8ff;--skin-faint:rgba(55,124,255,.13);--skin-border:rgba(61,147,255,.48);--skin-glow:rgba(31,116,235,.23);--skin-gradient:linear-gradient(110deg,#05235a,#10164a 48%,#06102e)}\n.app[data-fn-theme=\"seriea\"]{--skin-primary:#288ce9;--skin-secondary:#0dccbc;--skin-highlight:#defcff;--skin-faint:rgba(21,158,224,.12);--skin-border:rgba(32,176,225,.49);--skin-glow:rgba(25,157,255,.18);--skin-gradient:linear-gradient(110deg,#082450,#0b3e64 45%,#063435)}\n.app{background:radial-gradient(ellipse at 62% -8%,var(--skin-faint) 0%,transparent 64%),var(--fn-bg);}\n.ha-toolbar{min-height:60px;box-shadow:0 6px 24px rgba(0,0,0,.10);}\n.ha-toolbar .toolbar-logo{box-shadow:0 1px 12px var(--skin-glow);}\n.ha-toolbar .refresh-icon:hover,.ha-toolbar .menu-button:hover{border-color:var(--skin-primary);}\n.shell{max-width:1700px;padding:18px clamp(12px,2.2vw,36px) 60px;}\n.league-masthead{position:relative;overflow:hidden;min-width:0;margin:0 0 19px;\n  padding:clamp(16px,2vw,27px);min-height:clamp(122px,11vw,179px);\n  border:1px solid var(--skin-border);border-radius:19px;\n  display:flex;justify-content:space-between;align-items:center;gap:18px;\n  color:#fff;background-image:linear-gradient(90deg,rgba(4,8,25,.14),rgba(8,12,30,.14)),url('/football_news/assets/stadium.svg'),var(--skin-gradient);\n  background-size:cover,100% auto,cover;background-position:center,center 42%,center;\n  box-shadow:inset 0 1px 0 rgba(255,255,255,.09),0 15px 40px var(--skin-glow);\n}\n.league-masthead::after{content:'';position:absolute;inset:auto 0 0;height:3px;background:linear-gradient(90deg,var(--skin-primary),var(--skin-secondary),transparent);pointer-events:none}\n.league-brand-identity{position:relative;z-index:1;display:flex;align-items:center;gap:clamp(13px,2vw,25px);min-width:0}\n.league-mark{flex:0 0 clamp(62px,6.8vw,104px);width:clamp(62px,6.8vw,104px);height:clamp(62px,6.8vw,104px);\n  border:1.5px solid rgba(255,255,255,.55);border-radius:21px;display:grid;place-items:center;\n  font-weight:950;font-size:clamp(23px,3vw,39px);letter-spacing:-2px;color:#fff;\n  background:linear-gradient(125deg,var(--skin-primary),rgba(9,19,42,.86));\n  box-shadow:0 10px 35px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.34)}\n.league-mark span{line-height:1;filter:drop-shadow(0 2px 6px rgba(0,0,0,.32))}\n.league-brand-copy{min-width:0}.league-eyebrow{font-size:clamp(10px,.9vw,12px);font-weight:850;letter-spacing:2px;color:var(--skin-highlight)}\n.league-brand-copy h2{margin:4px 0;font-size:clamp(21px,3vw,41px);font-weight:900;line-height:1.1;letter-spacing:-.8px;overflow-wrap:break-word;text-shadow:0 2px 12px rgba(0,0,0,.3)}\n.league-subtitle{font-size:11px;font-weight:750;letter-spacing:.9px;color:rgba(246,250,255,.76)}\n.style-picker{position:relative;z-index:1;display:flex;align-items:flex-start;flex-direction:column;gap:5px;flex:0 1 222px;min-width:148px;color:white}\n.style-picker>span{font-size:11px;font-weight:800;color:rgba(255,255,255,.87)}\n.style-select{width:100%;min-width:0;border:1px solid rgba(255,255,255,.4);border-radius:11px;\n  background:#111c32;color:#fff;min-height:42px;padding:8px 10px;font-size:12px;font-weight:750}\n.style-select option{background:#151d31;color:#fff}\n.style-select:focus-visible{outline:3px solid var(--skin-highlight);outline-offset:3px}\n.view-controls{margin-bottom:13px}\n.fn-select:focus-visible{outline-color:var(--skin-primary)}\n.block,.leader-section{box-shadow:0 4px 16px rgba(0,0,0,.045)}\n.blockhead,.leader-section h4,.detail-section h3{border-left-color:var(--skin-primary);}\n.blockhead button{background:#a32b40;color:#fff!important;border-color:#a32b40}\n.blockhead button:focus-visible{outline:3px solid var(--skin-primary)}\n.blockhead{background:color-mix(in srgb,var(--fn-card) 93%,var(--skin-primary) 7%)}\n.leader-section h4{background:color-mix(in srgb,var(--fn-card) 92%,var(--skin-primary) 8%)}\n/* Responsive match cards: the card controls its sizing, not the full viewport.\n   Team names may wrap by words, but cannot shrink a column to one letter. */\n.tiles{container-type:inline-size;container-name:match-list;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(10px,1.2vw,17px)}\n.match{padding:clamp(13px,1.5vw,23px);min-width:0;border-radius:17px;\n  border-color:color-mix(in srgb,var(--fn-border) 82%,var(--skin-primary) 18%);\n  background:linear-gradient(153deg,var(--skin-faint),transparent 56%),var(--fn-card);\n  transition:border-color .15s ease;}\n.match:hover{border-color:var(--skin-border)}\n.matchhead{margin-bottom:clamp(15px,1.7vw,27px)}\n.teams{display:grid;grid-template-columns:minmax(0,1fr) minmax(46px,max-content) minmax(0,1fr);\n  align-items:center;gap:clamp(8px,1.25vw,19px);width:100%}\n.teams .side,.teams .side:last-child{align-items:center;justify-content:center;text-align:center;gap:clamp(5px,.55vw,10px)}\n.teams .team-identity,.teams .side:last-child .team-identity{display:flex;flex-direction:column;align-items:center;justify-content:center;\n  width:100%;gap:8px;min-width:0;text-align:center}\n.teams .team-identity img{width:clamp(40px,4.6vw,82px);height:clamp(40px,4.6vw,82px);\n  flex:0 0 auto;max-width:100%;object-fit:contain;filter:drop-shadow(0 5px 8px rgba(0,0,0,.16))}\n.teams .team-identity span{width:100%;min-width:0;font-size:clamp(13px,1.2vw,19px);font-weight:820;\n  line-height:1.3;text-align:center;overflow-wrap:break-word;word-break:normal;hyphens:none}\n.teams .score{font-size:clamp(24px,2.9vw,47px);font-variant-numeric:tabular-nums;\n  font-weight:930;letter-spacing:-.8px;text-align:center;min-width:0;white-space:nowrap;\n  color:var(--fn-text);text-shadow:0 2px 12px var(--skin-glow)}\n.teams .side .fav,.teams .side:last-child .fav{align-self:center;min-height:35px;min-width:35px}\n.matchfoot{margin-top:clamp(14px,1.6vw,22px);padding-top:10px;border-top:1px solid var(--fn-border)}\n/* Standings: numeric headings and cells share the exact center alignment.\n   Rank is centered; team column alone remains left-aligned. */\n.tablewrap table{border-collapse:collapse;min-width:680px;width:100%;table-layout:fixed;font-variant-numeric:tabular-nums}\n.tablewrap th,.tablewrap td{vertical-align:middle;text-align:center;white-space:nowrap}\n.tablewrap th:nth-child(1),.tablewrap td:nth-child(1){width:6.5%;text-align:center}\n.tablewrap th:nth-child(2),.tablewrap td:nth-child(2){width:29%;text-align:left;white-space:normal}\n.tablewrap th:nth-child(n+3),.tablewrap td:nth-child(n+3){text-align:center}\n.tablewrap .standing{min-width:0;gap:8px}\n.tablewrap .standing span{min-width:0;overflow-wrap:break-word;word-break:normal}\n/* small screens never overflow their panel; allow only table's own horizontal scroll */\n@container match-list (max-width: 890px){\n .teams .team-identity img{width:clamp(40px,7cqw,70px);height:clamp(40px,7cqw,70px)}\n .teams .team-identity span{font-size:clamp(12px,2.5cqw,16px)}\n .teams .score{font-size:clamp(22px,4.1cqw,36px)}\n}\n@container match-list (max-width: 590px){\n .teams{gap:7px;grid-template-columns:minmax(0,1fr) minmax(43px,max-content) minmax(0,1fr)}\n .teams .team-identity img{width:clamp(43px,13cqw,67px);height:clamp(43px,13cqw,67px)}\n .teams .team-identity span{font-size:clamp(12px,3.6cqw,16px)}\n .teams .score{font-size:clamp(22px,7cqw,32px)}\n}\n@media(max-width:760px){\n .tiles{grid-template-columns:minmax(0,1fr)}\n .league-masthead{min-height:128px}\n}\n@media(max-width:520px){\n .shell{padding:12px 13px 38px}\n .league-masthead{min-height:118px;padding:12px;gap:10px;flex-wrap:wrap}\n .league-brand-identity{gap:12px;flex:1 1 100%;}\n .league-mark{width:56px;height:56px;flex-basis:56px;border-radius:13px;font-size:22px}\n .league-eyebrow{font-size:9px;letter-spacing:1px}\n .league-brand-copy h2{font-size:clamp(18px,5vw,27px)}\n .league-subtitle{font-size:10px}\n .style-picker{flex:1 1 100%;min-width:0;gap:3px;flex-direction:row;align-items:center;justify-content:space-between}\n .style-picker>span{flex:0 0 auto}\n .style-select{max-width:235px;min-height:36px;font-size:12px}\n .teams .team-identity img{width:48px;height:48px}\n .teams .team-identity span{font-size:clamp(12px,3.6vw,15px)}\n .teams .score{font-size:clamp(22px,6.1vw,32px)}\n}\n@media(max-width:340px){\n .league-masthead{margin-bottom:12px}\n .league-mark{width:48px;height:48px;flex-basis:48px}\n .league-eyebrow{letter-spacing:.4px}\n .teams .team-identity img{width:39px;height:39px}\n .teams .team-identity span{font-size:12px}\n .teams .score{font-size:21px}\n .tablewrap{overflow-x:auto}\n}\n@media(prefers-reduced-motion:reduce){.match{transition:none}}\n\n/* Accessible table text in a dark page: browser defaults must not turn it black. */\n.tablewrap tbody td{color:var(--fn-text);background-color:transparent}\n.tablewrap tbody td:last-child{color:var(--fn-gold);font-weight:850}\n.tablewrap .standing,.tablewrap .standing span{color:var(--fn-text)}\n.tablewrap tbody .standing-zone.champion td:first-child{color:#f3c954}\n.league-mark{position:relative;}\n.league-mark img{position:absolute;inset:5px;width:calc(100% - 10px);height:calc(100% - 10px);object-fit:contain;border-radius:9px}\n.league-mark img[hidden]{display:none}\n";

const FN_V24_FULL_REDESIGN_STYLES = "/* Football News Stadium Night v24: an entirely new layout, not an add-on banner.\n * All stadium decorations are CSS + one pre-bundled small SVG. No fonts or\n * large images are requested when switching competitions. */\n.app{\n  --arena-ink:#f5f7ff;--arena-muted:#b1bdd6;--arena-line:rgba(183,201,255,.18);\n  --arena-glass:rgba(8,15,36,.88);--arena-surface:#0b1229;\n  --arena-bright:#ffffff;--arena-gold:#ffcc65;\n  --fn-text:var(--arena-ink);--fn-muted:var(--arena-muted);\n  --fn-card:var(--arena-surface);--fn-bg:#080c1c;--fn-border:var(--arena-line);\n  --fn-gold:var(--arena-gold);\n  background:radial-gradient(ellipse at 55% -18%,var(--skin-glow),transparent 56%),#070b18;\n  color:var(--arena-ink);color-scheme:dark;isolation:isolate;\n  font-size:14px;min-height:100vh;\n}\n.stadium-layout{display:grid;grid-template-columns:84px minmax(0,1fr);min-height:100vh;width:100%;min-width:0}\n.stadium-rail{position:sticky;top:0;align-self:start;height:100vh;display:flex;flex-direction:column;\n  align-items:center;gap:22px;padding:16px 8px 20px;\n  border-right:1px solid var(--skin-border);\n  background:linear-gradient(170deg,var(--skin-faint) 0%,rgba(4,9,27,.94) 34%,#070b19 100%);\n  box-shadow:inset 4px 0 0 var(--skin-primary);z-index:5;\n}\n.stadium-rail-top{height:67px;display:flex;align-items:center;justify-content:center;width:100%;border-bottom:1px solid var(--arena-line)}\n.stadium-rail-logo{display:grid;place-items:center;width:53px;height:53px;background:linear-gradient(135deg,var(--skin-primary),#11152f 78%);\n  border:1px solid var(--skin-border);border-radius:17px;box-shadow:0 0 26px var(--skin-glow)}\n.stadium-rail-logo img{width:40px;height:40px;object-fit:contain;border-radius:10px}\n.stadium-rail-nav{width:100%;display:flex;flex-direction:column;align-items:center;gap:9px;min-height:0;overflow-y:auto;scrollbar-width:none}\n.stadium-rail-nav::-webkit-scrollbar{display:none}\n.stadium-rail-nav button{height:52px;width:57px;display:grid;place-items:center;border-radius:14px;\n  background:transparent;color:#9daacb;border:1px solid transparent;transition:background .16s,border-color .16s,color .16s;flex-shrink:0}\n.stadium-rail-nav button:hover{background:rgba(255,255,255,.10);color:white}\n.stadium-rail-nav button.active{color:white;background:linear-gradient(130deg,var(--skin-primary),var(--skin-secondary));\n  border-color:rgba(255,255,255,.45);box-shadow:0 0 23px var(--skin-glow),inset 0 1px 0 #ffffff51}\n.stadium-rail-nav svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}\n.stadium-rail-status{margin-top:auto;display:flex;flex-direction:column;align-items:center;gap:5px;color:#aeb9d3;font-weight:900;font-size:9px;letter-spacing:1.2px}\n.stadium-rail-status i{width:9px;height:9px;border-radius:100%;background:#43dfa7;box-shadow:0 0 14px #43dfa7a1}\n.stadium-workspace{min-width:0;position:relative;overflow:clip;background:\n  radial-gradient(ellipse at 85% 0%,var(--skin-faint),transparent 38%),\n  linear-gradient(180deg,#0b0d20 0%,#090d1b 430px,#060a15 100%)}\n/* The toolbar is part of the stadium shell, not the old standalone dashboard. */\n.app .ha-toolbar{position:relative;z-index:20;display:flex;justify-content:space-between;gap:12px;\n  min-height:69px;padding:13px clamp(16px,2.1vw,32px);\n  background:linear-gradient(95deg,rgba(7,12,30,.92),rgba(8,13,31,.65));\n  border-bottom:1px solid var(--arena-line);box-shadow:none;backdrop-filter:none}\n.app .ha-toolbar strong{margin:0 auto 0 0;color:#fff;font-size:15px;font-weight:900;letter-spacing:.1px}\n.app .ha-toolbar .toolbar-logo{height:33px;width:33px;border-radius:9px;object-fit:contain;display:none}\n.app .ha-toolbar .menu-button,.app .ha-toolbar .refresh-icon{min-width:42px;min-height:42px;\n  background:rgba(255,255,255,.055);border:1px solid var(--arena-line);color:#fff;display:grid;place-items:center;\n  font-size:23px;padding:3px;border-radius:12px;box-shadow:none}\n.app .ha-toolbar .menu-button:hover,.app .ha-toolbar .refresh-icon:hover{background:var(--skin-faint);border-color:var(--skin-primary)}\n.stadium-top-kicker{font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:1.9px;color:var(--skin-highlight);display:flex;align-items:center;gap:8px}\n.stadium-top-kicker:before{content:'';width:8px;height:8px;background:var(--skin-primary);border-radius:50%;box-shadow:0 0 12px var(--skin-primary)}\n.app .shell{display:block;max-width:1660px;margin:auto;padding:clamp(15px,2vw,28px) clamp(14px,2.5vw,38px) 80px;\n  grid-template-columns:none;gap:0;min-width:0}\n.app .main{min-width:0;width:100%;margin:0}\n/* Identity, stadium image and all filters live in ONE unified main header. */\n.app .league-masthead{position:relative;min-width:0;display:flex;flex-direction:column;justify-content:space-between;gap:32px;\n  margin:0 0 24px;border-radius:24px;border:1px solid var(--skin-border);overflow:hidden;\n  min-height:295px;padding:clamp(20px,2.5vw,36px);\n  background-image:linear-gradient(90deg,rgba(7,8,33,.9) 0%,rgba(9,12,37,.65) 48%,rgba(7,14,37,.32) 100%),\n    linear-gradient(0deg,rgba(4,9,24,.95) 0%,transparent 54%),\n    url('/football_news/assets/stadium.svg'),var(--skin-gradient);\n  background-position:center,center,center 35%,center;background-size:cover,cover,cover,cover;\n  box-shadow:0 22px 42px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.16)}\n.app .league-masthead:before{content:'';position:absolute;inset:0;pointer-events:none;\n  background:linear-gradient(135deg,var(--skin-faint),transparent 55%),\n    radial-gradient(ellipse at 69% 1%,rgba(255,255,255,.22),transparent 45%)}\n.app .league-masthead:after{height:4px;z-index:2;background:linear-gradient(90deg,var(--skin-primary),var(--skin-secondary),var(--skin-primary))}\n.app .league-brand-identity{align-items:center;gap:clamp(16px,2.2vw,29px);z-index:1}\n.app .league-mark{width:clamp(73px,7.8vw,115px);height:clamp(73px,7.8vw,115px);\n  flex:0 0 clamp(73px,7.8vw,115px);border-radius:20px;\n  background:linear-gradient(138deg,var(--skin-primary),rgba(11,20,42,.73) 85%);\n  border:1px solid #ffffff86;box-shadow:0 16px 35px #0008,0 0 35px var(--skin-glow)}\n.app .league-brand-copy h2{font-size:clamp(26px,3.7vw,52px);color:white;max-width:100%;margin:4px 0 7px;\n  line-height:1.06;letter-spacing:-1.6px;text-shadow:0 4px 20px #000a}\n.app .league-eyebrow{color:#eff5ff;font-size:clamp(10px,.86vw,12px);letter-spacing:1.8px}\n.app .league-subtitle{color:#d0ddff;letter-spacing:2.4px}\n.stadium-hero-bottom{z-index:2;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:clamp(12px,1.8vw,22px);\n  align-items:end;width:100%;min-width:0}\n.app .view-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(10px,1.5vw,20px);\n  align-items:end;margin:0;min-width:0}\n.app .select-group,.app .style-picker{min-width:0}\n.app .select-group label,.app .style-picker>span{display:block;font-size:11px;font-weight:800;letter-spacing:.25px;color:#e2eaff;margin:0 0 7px}\n.app .fn-select,.app .style-select{height:47px;min-height:47px;padding:9px 13px;background:rgba(7,10,31,.78);\n  border:1px solid rgba(205,219,255,.36);border-radius:11px;color:#fff;font-size:13px;font-weight:750;box-shadow:0 8px 17px #0002;\n  width:100%;max-width:none;appearance:auto;color-scheme:dark}\n.app .fn-select option,.app .style-select option{color:#fff;background:#12172e}\n.app .style-picker{display:flex;flex-direction:column;align-items:stretch;justify-content:end;width:clamp(165px,17vw,240px);\n  flex:none;gap:0;color:#fff}\n.app .style-select{font-weight:650}\n.stadium-body{min-width:0;max-width:100%;position:relative}\n/* Entirely new scoreboard cards: compact header + bold, spacious score line. */\n.app .tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(12px,1.35vw,20px);container-type:normal}\n.app .match{position:relative;min-width:0;min-height:230px;display:flex;flex-direction:column;\n  border-radius:21px;padding:clamp(16px,1.8vw,25px);color:#fff;\n  border:1px solid var(--skin-border);\n  background:radial-gradient(ellipse at 50% -55%,var(--skin-faint),transparent 95%),\n    linear-gradient(145deg,rgba(19,27,57,.96),rgba(7,11,29,.99));\n  box-shadow:inset 0 1px 0 #ffffff17,0 12px 28px rgba(0,0,0,.13)}\n.app .match:hover{border-color:var(--skin-primary);box-shadow:0 8px 30px var(--skin-glow),inset 0 1px 0 #ffffff19}\n.app .matchhead{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;\n  margin:0 0 17px;color:#c1cbe3;font-weight:700;font-size:11px;line-height:1.5}\n.app .matchhead>span{max-width:62%;min-width:0;overflow-wrap:anywhere}\n.app .matchhead .mini{display:flex;gap:7px;align-items:center;flex:0 0 auto}\n.app .mark{border:1px solid rgba(255,255,255,.1);background:rgba(191,197,222,.16);color:#f3f4ff;\n  font-size:10px;border-radius:20px;padding:5px 9px;white-space:nowrap}\n.app .mark.live{color:#fff;background:#bb243d}\n.app .teams{display:grid;grid-template-columns:minmax(0,1fr) minmax(70px,max-content) minmax(0,1fr);\n  align-items:center;gap:clamp(9px,1.4vw,21px);flex:1;margin:auto 0;min-height:112px}\n.app .teams .side,.app .teams .side:last-child{display:flex;flex-direction:column;min-width:0;\n  align-items:center;justify-content:center;gap:5px;max-width:100%}\n.app .teams .team-identity,.app .teams .side:last-child .team-identity{display:flex;flex-direction:column;align-items:center;\n  justify-content:center;gap:11px;text-align:center;min-width:0;max-width:100%}\n.app .teams .team-identity img{height:clamp(51px,5.1vw,85px);width:clamp(51px,5.1vw,85px);\n  object-fit:contain;filter:drop-shadow(0 9px 12px rgba(0,0,0,.30))}\n.app .teams .team-identity span{width:100%;max-width:100%;color:#fff;font-size:clamp(13px,1.08vw,18px);\n  line-height:1.28;font-weight:820;overflow-wrap:break-word;word-break:normal;text-align:center}\n.app .teams .score{font-size:clamp(28px,3.3vw,51px);font-weight:950;min-width:0;\n  line-height:1.08;color:#fff;white-space:nowrap;letter-spacing:-1.4px;text-shadow:0 4px 15px #000b}\n.app .teams .fav{border:0!important;min-width:30px;min-height:26px!important;padding:0;\n  background:transparent!important;color:#e4c7ba;font-size:19px}\n.app .teams .fav.on{color:#ffca52}\n.app .matchfoot{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:9px;align-items:center;\n  margin-top:14px;padding-top:13px;border-top:1px solid var(--arena-line);font-size:11px;color:#b4c1dc}\n.app .matchfoot>span:first-child{min-width:0;overflow-wrap:break-word}\n.app .matchfoot .detail-btn{border:1px solid var(--skin-border);border-radius:9px;background:var(--skin-faint);\n  color:#f2f7ff;padding:7px 13px;min-height:32px;white-space:nowrap;font-size:12px;font-weight:750}\n/* Generic sections, preview cards, leaders, news and league table share the new surfaces. */\n.app .block,.app .leader-section,.app .club-profile-card{background:linear-gradient(153deg,rgba(19,27,51,.93),rgba(8,12,27,.99));\n  border:1px solid var(--skin-border);box-shadow:0 16px 30px #0002;border-radius:20px;min-width:0}\n.app .block{padding:clamp(16px,1.6vw,24px)}\n.app .blockhead{display:flex;gap:10px;justify-content:space-between;align-items:center;background:transparent;\n  border:0;border-bottom:1px solid var(--arena-line);border-radius:0;padding:0 0 13px;margin:0 0 16px}\n.app .blockhead h3{font-size:clamp(16px,1.35vw,23px);color:#fff;letter-spacing:-.3px;font-weight:860}\n.app .blockhead button{color:var(--skin-highlight)!important;background:transparent;border:0;border-radius:8px;\n  padding:8px 7px;font-size:12px;box-shadow:none;white-space:nowrap}\n.app .overview-previews{gap:clamp(12px,1.6vw,21px)}\n.app .overview-previews .block{min-height:194px}\n.app .preview-score{font-size:clamp(24px,2.6vw,38px);color:#fff;letter-spacing:-1px}\n.app .preview-team img{width:clamp(42px,5vw,72px);height:clamp(42px,5vw,72px)}\n.app .preview-team span,.app .preview-club span{color:#f7f9ff}\n.app .preview-mini-table td{border-bottom:1px solid var(--arena-line);font-size:13px;padding:11px 6px}\n.app .preview-mini-table td:last-child{color:var(--skin-highlight);font-size:17px}\n.app .preview-mini-game{border-bottom:1px solid var(--arena-line);padding:13px 0}\n.app .news-card{position:relative;background:linear-gradient(145deg,rgba(18,29,58,.92),rgba(9,13,32,.98));\n  border:1px solid var(--arena-line);color:#fff;border-radius:16px;padding:19px 20px;margin:10px 0}\n.app .news-card:hover{border-color:var(--skin-primary)}\n.app .news-card strong{display:block;color:#fff;font-weight:830;font-size:15px;line-height:1.45}\n.app .news-card .snippet{color:#b8c5dc}\n.app .news-card small{color:var(--skin-highlight)}\n.app .leader-section{padding:19px}\n.app .leader-section h4{background:transparent;color:#fff;border:0;border-bottom:1px solid var(--arena-line);\n  padding:0 0 12px;margin:0 0 6px;font-size:21px}\n.app .leader-entry{border-bottom:1px solid var(--arena-line);padding:12px 0}\n.app .leader-entry .player-info strong{color:#fff}\n.app .leader-entry .value{font-size:20px;color:var(--skin-highlight)}\n.app .tablewrap{background:linear-gradient(150deg,rgba(18,29,58,.75),rgba(7,12,29,.97));\n  border:1px solid var(--skin-border);border-radius:18px;overflow-x:auto;min-width:0}\n.app .tablewrap table{border-collapse:collapse;table-layout:fixed;min-width:710px;width:100%}\n.app .tablewrap thead{background:color-mix(in srgb,var(--skin-primary) 13%,#121a37)}\n.app .tablewrap th{background:transparent;color:#e7ecfa;text-align:center;white-space:nowrap;\n  padding:16px 7px;font-size:11px;letter-spacing:.25px;font-weight:850}\n.app .tablewrap th:nth-child(2){text-align:left}\n.app .tablewrap td{padding:12px 7px;border-bottom:1px solid var(--arena-line);text-align:center;\n  font-weight:650;color:#eef3ff;font-variant-numeric:tabular-nums}\n.app .tablewrap td:nth-child(2){text-align:left}\n.app .tablewrap tr:nth-child(even){background:rgba(255,255,255,.032)}\n.app .tablewrap .standing span{color:#fff;font-weight:750}\n.app .tablewrap tbody tr:hover{background:var(--skin-faint)}\n.app .round-navigation,.app .month-controls{background:linear-gradient(115deg,rgba(18,26,52,.9),rgba(8,13,30,.95));\n  border:1px solid var(--skin-border);border-radius:15px;padding:14px}\n.app .round-navigation button{color:#fff;background:#141d36;border-color:var(--arena-line)}\n.app .club-profile-intro h3,.app .club-profile-card{color:#fff}\n.app .quiet,.app .notice,.app .warn,.app .snapshot-notice{background:rgba(12,20,40,.91);\n  border-color:var(--arena-line);color:#c1cde7}\n.app .snapshot-notice{border-left:3px solid var(--skin-primary)}\n.app .modal-body,.app .modal-close{background:#10182f;color:#fff;border-color:var(--arena-line)}\n.app .fn-select:focus-visible,.app button:focus-visible{outline:3px solid var(--skin-highlight);outline-offset:2px}\n@media(min-width:1700px){.app .teams .team-identity img{width:95px;height:95px}}\n@media(max-width:1120px){\n  .stadium-layout{grid-template-columns:68px minmax(0,1fr)}\n  .stadium-rail{padding-left:4px;padding-right:4px}\n  .stadium-rail-nav button{width:50px;height:49px}\n  .app .league-masthead{min-height:270px}\n  .stadium-hero-bottom{grid-template-columns:1fr}\n  .app .style-picker{width:100%;max-width:260px;flex-direction:row;align-items:center;gap:12px}\n  .app .style-picker>span{margin:0}\n}\n@media(max-width:800px){\n  .stadium-layout{grid-template-columns:minmax(0,1fr)}\n  .stadium-rail{display:none}\n  .app .ha-toolbar .toolbar-logo{display:block}\n  .app .shell{padding:13px 13px 50px}\n  .app .tiles{grid-template-columns:minmax(0,1fr)}\n  .app .league-masthead{min-height:255px;gap:24px;padding:19px;border-radius:19px}\n  .app .league-brand-copy h2{font-size:clamp(25px,5.8vw,40px)}\n  .app .league-mark{height:68px;width:68px;flex-basis:68px}\n}\n@media(max-width:550px){\n  .app .ha-toolbar{min-height:59px;padding:8px 12px}\n  .app .league-masthead{padding:18px 13px 16px;gap:17px;min-height:300px}\n  .app .league-brand-identity{gap:11px}\n  .app .league-brand-copy h2{font-size:clamp(21px,6.3vw,31px);letter-spacing:-.6px}\n  .app .league-eyebrow{letter-spacing:.65px;font-size:9px}\n  .app .league-subtitle{font-size:10px;letter-spacing:.5px}\n  .app .league-mark{height:56px;width:56px;flex-basis:56px;border-radius:14px}\n  .stadium-hero-bottom{gap:11px}\n  .app .view-controls{gap:8px;grid-template-columns:1fr 1fr}\n  .app .fn-select{font-size:12px;padding:9px 7px;height:44px}\n  .app .style-picker{max-width:none;justify-content:space-between}\n  .app .style-select{max-width:215px;min-height:38px;height:38px}\n  .app .match{min-height:224px;padding:15px}\n  .app .teams{gap:7px;grid-template-columns:minmax(0,1fr) minmax(54px,max-content) minmax(0,1fr)}\n  .app .teams .team-identity img{width:clamp(44px,13vw,64px);height:clamp(44px,13vw,64px)}\n  .app .teams .team-identity span{font-size:clamp(12px,3.45vw,15px)}\n  .app .teams .score{font-size:clamp(25px,6.4vw,33px)}\n  .app .matchhead{margin-bottom:13px}\n  .app .matchfoot{grid-template-columns:minmax(0,1fr) auto;gap:5px}\n  .app .matchfoot>span:nth-child(2){display:none}\n  .app .block{padding:16px}\n}\n@media(max-width:340px){\n  .app .view-controls{grid-template-columns:1fr}\n  .app .league-masthead{min-height:355px}\n  .app .teams .team-identity span{font-size:12px}\n  .app .teams .team-identity img{width:42px;height:42px}\n  .app .teams .score{font-size:23px}\n}\n@media(prefers-reduced-motion:reduce){.app .match,.stadium-rail-nav button{transition:none}}\n@media(max-width:550px){\n .stadium-top-kicker{display:none}\n .app .ha-toolbar strong{flex:1 1 auto;margin-left:0;margin-right:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n}\n/* Each competition has a distinct, local, lightweight stadium drawing. */\n.app[data-fn-theme=\"premier\"]{--arena-stadium:url('/football_news/assets/stadium-premier.svg')}\n.app[data-fn-theme=\"laliga\"]{--arena-stadium:url('/football_news/assets/stadium-laliga.svg')}\n.app[data-fn-theme=\"bundesliga\"]{--arena-stadium:url('/football_news/assets/stadium-bundesliga.svg')}\n.app[data-fn-theme=\"champions\"]{--arena-stadium:url('/football_news/assets/stadium-champions.svg')}\n.app[data-fn-theme=\"seriea\"]{--arena-stadium:url('/football_news/assets/stadium-seriea.svg')}\n.app .league-masthead{background-image:linear-gradient(90deg,rgba(7,8,33,.80) 0%,rgba(9,12,37,.50) 48%,rgba(7,14,37,.30) 100%),linear-gradient(0deg,rgba(4,9,24,.93) 0%,transparent 54%),var(--arena-stadium,url('/football_news/assets/stadium.svg')),var(--skin-gradient)}\n\n/* Verified competition marks only: no league abbreviation disguised as a crest. */\n.app .league-mark{position:relative;display:flex;align-items:center;justify-content:center;\n  padding:8px;isolation:isolate;overflow:hidden;background:rgba(2,10,26,.54);\n  border:1px solid rgba(255,255,255,.30);border-radius:20px}\n.app .league-mark img{display:block;max-width:100%;max-height:100%;width:100%;height:100%;\n  object-fit:contain;filter:drop-shadow(0 4px 9px rgba(0,0,0,.30));border:0}\n.app .league-mark .league-fallback{display:none;color:#dce9ff;width:70%;height:70%;align-items:center;justify-content:center}\n.app .league-mark .league-fallback svg{width:100%;height:100%}\n.app .league-mark.is-missing-logo .league-fallback{display:flex}\n@media(max-width:550px){.app .league-mark{padding:5px;border-radius:13px}}\n";
const FN_V26_POLISH = `
/* Keep dropdowns only; the accessible name lives on each select aria-label. */
.app .stadium-hero-bottom{align-items:end;gap:clamp(8px,1.2vw,16px)}
.app .view-controls{margin:0;align-items:end}
.app .select-group,.app .style-picker{gap:0}
.app .style-picker{align-self:end;justify-content:end;min-height:44px}
.app .fn-select,.app .style-select{min-height:44px}
/* ESPN league logos often have dark/navy artwork; a high-contrast shield surface
   is required so the real crest stays readable on a dark stadium background. */
.app .league-mark{background:linear-gradient(145deg,#ffffff 0%,#ebeffb 100%);
 border:2px solid rgba(255,255,255,.92);padding:clamp(6px,.7vw,11px);
 box-shadow:0 0 0 4px rgba(255,255,255,.08),0 10px 28px #0008;
 border-radius:20px;overflow:hidden}
.app .league-mark img{filter:drop-shadow(0 2px 3px rgba(20,15,40,.15));image-rendering:auto}
.app .league-mark .league-fallback{color:#24385b}
.app .league-mark[data-league-code="uefa.champions"],.app .league-mark.is-light-art{background:linear-gradient(145deg,#102658,#020c2e);border-color:#c6d9ff}
.app .league-mark[data-league-code="uefa.champions"] .league-fallback{color:#dce9ff}
.app .league-mark[data-league-code="uefa.europa"]{background:linear-gradient(145deg,#f2f4fa,#f3e5d4)}
/* Reuse the same grid dimensions for team emblems, including in Top 3 previews. */
.app .leader-entry{min-width:0;grid-template-columns:24px 54px minmax(0,1fr) minmax(30px,max-content)}
.app .overview-leader-entry{grid-template-columns:28px 48px minmax(0,1fr) minmax(22px,max-content)}
.app .leader-entry .player-info{min-width:0}
.app .leader-entry .player-info strong,.app .leader-entry .player-info small{overflow-wrap:break-word;word-break:normal}
@media(max-width:600px){
 .app .stadium-hero-bottom{gap:9px}
 .app .style-picker{width:100%;max-width:none;display:block}
 .app .style-select{width:100%;max-width:none}
}
@media(max-width:365px){
 .app .leader-entry{grid-template-columns:18px 42px minmax(0,1fr) minmax(24px,max-content);gap:6px}
 .app .overview-leader-entry{grid-template-columns:22px 40px minmax(0,1fr) minmax(22px,max-content);gap:6px}
 .app .league-mark{border-radius:12px;padding:5px}
}
`;
const FN_TOAST_TTL_MS = 20000;
const FN_LIVE_POPUP_TTL_MS = 20000;
const FN_V24_NAV_PATHS = Object.freeze({
 overview:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
 live:'<circle cx="12" cy="12" r="2"/><path d="M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16"/>',
 fixtures:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 18h2"/>',
 results:'<path d="M8 21h8M12 17v4M7 3h10v7a5 5 0 0 1-10 0V3ZM7 5H4a3 3 0 0 0 3 6M17 5h3a3 3 0 0 1-3 6"/>',
 table:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
 leaders:'<circle cx="12" cy="8" r="4"/><path d="M6 20c0-4 2-6 6-6s6 2 6 6M4 21h16M17 3l1 2 2 .4-1.5 1.5"/>',
 clubs:'<path d="m12 2 2.6 5.6 6.2.8-4.5 4.3 1.1 6.2L12 16l-5.4 2.9 1.1-6.2-4.5-4.3 6.2-.8L12 2Z"/>',
 news:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h5M7 16h10M15 12h2"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2"/>'
});
class FootballNewsPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:'open'});
    this.tab = 'overview';
    this.selectedLeague = 'all';
    this.visualStyle = 'auto';
    this.modal = null;
    // The server owns the last-known-good disk cache. A new device must not
    // bootstrap from a different browser's stale (or untrusted) snapshot.
    this.data = DEFAULT_DATA;
    this._snapshotAt = 0;
    this._showingCached = false;
    this._uiRevision = -1;
    this._uiSavePending = 0;
    this._uiWrite = Promise.resolve();
    this._syncPending = false;
    this._subscriptions = [];
    this._subscribedConnection = null;
    this._emptyResponses = 0;
    // An empty WebSocket snapshot during HA cold start is not proof that the
    // user removed every configured competition. Never erase last-good data.
    this._registryPending = true;
    // Separate "league registry arrived" from "football content has arrived".
    // A WebView can be hidden on first open despite still having a blank view.
    this._needsHydration = true;
    this._registryEverReady = false;
    this._serverStatus = null;
    this._serverVersion = '';
    this._receivedSnapshot = false;
    this._cacheState = 'restoring';
    this._espnWaitSeconds = 0;
    this._espnReadyAt = 0;
    this._espnGraceTimer = null;
    this._emptySince = 0;
    this._retryCount = 0;
    this._retryTimer = null;
    this._matchDetailPending = false;
    this._matchWasLiveAt = 0;
    this.locale = FN_WORDS[this.data.language] ? this.data.language : 'vi';
    this.leaderCache = {}; // HA coordinator persists leader data centrally.
    this.favouriteFormCache = {}; // Optional recent fixtures from the shared HA provider (RAM only).
    this.teamCache = {};
    this.logoCache = {}; // Server-owned logo index; never persisted on the device.
    this._logoPending = new Set();
    this._logoRefreshTimer = null;
    this.clubCache = {};
    this._clubBriefPending = new Set();
    this.monthData = null;
    // These entries are never persisted on the device. Their source of truth
    // is the per-month Home Assistant Store, shared by all signed-in clients.
    this.overviewMonthCache = {};
    this.monthLimit = 30;
    this.roundIndex = null;
    this.fixtureSearch = '';
    this.setupState = '';
    this.setupBusy = false;
    const localMonth = new Date();
    this.monthValue = `${localMonth.getFullYear()}-${String(localMonth.getMonth()+1).padStart(2,'0')}`;
    this._monthRequestId = 0;
    this._monthPrefetchedKey = '';
    this.audioEnabled = false;
    this._narrow = false;
    this._searchTeam = '';
    this._loading = false;
    this._connectionEpoch = 0;
    this._observedConnection = null;
    this._lastManualRetry = 0;
    this._fastBootstrapDone = false;
    this._lastAttempt = 0;
    this._last = 0;
    this.error = '';
    this.saveStatus = null;
    // Native in-panel toasts expire 20 seconds after first appearance.
    // Re-rendering, a persistent warning, or a slow WebSocket cannot extend TTL.
    this._toastActive = new Map();
    this._toastSeen = new Set();
    // Suppress repeated popups when HA transitions in/out of the same error
    // during reconnect. This is only in memory for the current page session.
    this._toastLastShown = new Map();
    this._toastTimer = null;
    this._liveActive = new Map();
    this._liveQueue = [];
    this._liveSeen = new Set();
    this._liveTimer = null;
    this._onLiveEvent = event => this.receiveLiveEvent(event?.data);
    this.savingFavourite = false;
    this._hass = null;
    this._diagEvents = [];
    this._diagOpen = false;
    this._diagSession = `fn-${Date.now().toString(36)}`;
    this._diagSequence = 0;
    this._lastTrace = '';
    this._onVisibility = () => {if (!document.hidden) void this.load({force:this._loading && Date.now()-this._lastAttempt>2500});};
    this._onOnline = () => {void this.load({force:this._loading && Date.now()-this._lastAttempt>2500});};
    this._onLeadersUpdated = event => {
      const league=event?.data?.league;
      if (league && this.leaderCache[league]) delete this.leaderCache[league];
      this._onSharedUpdate();
    };
    this._onSharedUpdate = () => {
      if (this._loading || this._uiSavePending) this._syncPending = true;
      else void this.load();
    };
    this.shadowRoot.addEventListener('error', event => {
      // Remote image servers may be unreachable to an individual device,
      // even though the crest URL is correctly saved in HA Store.
      if (event.target.matches?.('.team-identity img,.preview-match-club img,.preview-team img,.standing img,.preview-club img,.team-entry img,.club-badge img,.detail-team-logo img,.detail-match-score img')) {
        event.target.hidden=true;
        const parent=event.target.parentElement;
        if (parent && !parent.querySelector('.fn-badge-image-fallback') && typeof document!=='undefined') {
          const fallback=document.createElement('span');
          fallback.className='fn-badge-image-fallback';
          fallback.setAttribute('aria-hidden','true');
          fallback.textContent='⚽';
          parent.insertBefore(fallback,event.target);
        }
      }
      // A missing ESPN league crest must never cover the lightweight badge.
      if (event.target.matches?.('.league-mark img')) { event.target.hidden=true; event.target.closest('.league-mark')?.classList.add('is-missing-logo'); }
      if (event.target.matches?.('.club-leader-logo img')) { event.target.hidden=true; event.target.closest('.club-leader-logo')?.classList.add('is-missing-logo'); }
      if (event.target.matches?.('.fn-stat-team-crest img,.fn-lineup-team-crest img')) {
        event.target.hidden=true;
        const fallback=event.target.parentElement?.querySelector('.fn-crest-fallback');
        if(fallback)fallback.hidden=false;
      }
    }, true);
    this.shadowRoot.addEventListener('click', event => this._click(event));
    this.shadowRoot.addEventListener('change', event => {
      if (event.target.matches('[data-view-select]')) void this.chooseView(event.target.value);
      if (event.target.matches('[data-league-select]')) void this.chooseLeague(event.target.value);
      if (event.target.matches('[data-style-select]')) {
        const selected=event.target.value;
        if (FN_STYLE_IDS.includes(selected)) {
          this.visualStyle=selected;
          void this.saveUIState({style:selected});
          this.render();
        }
      }
      // Remember the month without re-rendering a native date picker mid-use.
      if (event.target.matches('[data-month-input]')) this.monthValue=event.target.value;
      if (event.target.matches('[data-fixture-search]')) {
        this.fixtureSearch=event.target.value.trim();
        const query=this.foldName(this.fixtureSearch);
        if(query){
          const rounds=this.fixtureRounds(this.merged().fixtures);
          const target=rounds.findIndex(r=>r.fixtures.some(f=>this.foldName(`${f.home?.name||''} ${f.away?.name||''} ${f.home?.short_name||''} ${f.away?.short_name||''}`).includes(query)));
          if(target>=0)this.roundIndex=target;
        }
        this.render();
      }
    });
    this.shadowRoot.addEventListener('input', event => {
      if (event.target.matches('[data-fixture-search]')) {
        this.fixtureSearch = event.target.value;
        this.updateFixtureVisibility();
        this.updateTeamSuggestions();
        return;
      }
      if (!event.target.matches('[data-team-search]')) return;
      this._searchTeam = event.target.value.toLocaleLowerCase().trim();
      this.shadowRoot.querySelectorAll('[data-team-name]').forEach(row => {
        row.hidden = !row.dataset.teamName.toLocaleLowerCase().includes(this._searchTeam);
      });
    });
  }
  // Local ring buffer contains ONLY connection state, phases, timings and
  // league counts; never log a token, account ID, full WS message or payload.
  diagnostic(phase, details = '') {
    const line = `${new Date().toISOString()} [${this._diagSession}] ${phase}${details ? ' | ' + details : ''}`;
    this._diagEvents.push(line);
    if (this._diagEvents.length > 100) this._diagEvents.shift();
    if (typeof console !== 'undefined') console.info('[Football News][DIAG]', line);
    return line;
  }
  diagnosticText() {
    return `Football News frontend 2026.12.07.1\nServer: ${this._serverVersion||'no_response'}\n` +
      `HA hass: ${Boolean(this._hass)}, socket: ${Boolean(this._hass?.connection)}, ` +
      `loaded: ${this._receivedSnapshot}, leagues: ${this.leagues().length}, ` +
      `store: ${this._cacheSource||'unknown'}, trace: ${this._lastTrace||'none'}\n` +
      `server_debug: ${this._serverDiagnostic ? JSON.stringify(this._serverDiagnostic) : 'none'}\n` +
      `storage_status: ${this._serverStatus ? JSON.stringify(this._serverStatus) : 'none'}\n` +
      this._diagEvents.join('\n');
  }
  diagnosticMarkup() {
    if (!this._diagOpen) return '';
    return `<section class="fn-trace" role="region" aria-label="Football News diagnostic">` +
      `<div class="fn-trace-bar"><strong>Football News · Log chẩn đoán</strong>` +
      `<button type="button" data-copy-diagnostics>Sao chép log</button>` +
      `<button type="button" data-toggle-diagnostics>Đóng</button></div>` +
      `<pre>${esc(this.diagnosticText())}</pre></section>`;
  }
  // Home Assistant is the single durable source of truth for preferences.
  // Field-level writes are serialized to avoid racing two quick UI changes.
  saveUIState(changes) {
    this._uiSavePending++;
    this._uiWrite = this._uiWrite.catch(() => {}).then(async () => {
      const saved = await this.request({type:'football_news/set_ui_state',...changes});
      if (Number.isSafeInteger(saved?.revision))
        this._uiRevision=Math.max(this._uiRevision,saved.revision);
    }).catch(error => {
      console.warn('[Football News] Server UI settings not saved', String(error?.message || error));
      this._uiRevision=-1; // Re-read the authoritative version after an error.
      this._syncPending=true;
      this.saveStatus={ok:false,message:this.locale==='vi'
        ? 'Không lưu được tùy chọn trên Home Assistant. Kiểm tra kết nối/log.'
        : 'Could not save settings to Home Assistant. Check connection/logs.'};
      if (this.isConnected) this.render();
    }).finally(() => {
      this._uiSavePending--;
      if (!this._uiSavePending && this._syncPending) {
        this._syncPending=false;
        if (this.isConnected) void this.load();
      }
    });
    return this._uiWrite;
  }
  applyServerUI(settings) {
    if (!settings || this._uiSavePending ||
        !Number.isSafeInteger(settings.revision) ||
        settings.revision <= this._uiRevision) return;
    if (VIEW_KEYS.includes(settings.tab)) this.tab=settings.tab;
    if (typeof settings.league === 'string') this.selectedLeague=settings.league;
    if (FN_STYLE_IDS.includes(settings.style)) this.visualStyle=settings.style;
    this._uiRevision=settings.revision;
    this.roundIndex=null;
  }
  subscribeSharedUpdates() {
    const connection=this._hass?.connection;
    if (!connection || typeof connection.subscribeEvents !== 'function' ||
        this._subscribedConnection === connection) return;
    this.unsubscribeSharedUpdates();
    this._subscribedConnection=connection;
    for (const type of ['football_news_preferences_updated','football_news_ui_state_updated','football_news_data_updated','football_news_leaders_updated','football_news_live_event']) {
      Promise.resolve(connection.subscribeEvents(type==='football_news_live_event'?this._onLiveEvent:(type==='football_news_leaders_updated'?this._onLeadersUpdated:this._onSharedUpdate),type)).then(unsubscribe => {
        if (this._subscribedConnection === connection && this.isConnected) {
          if (typeof unsubscribe === 'function') this._subscriptions.push(unsubscribe);
        } else if (typeof unsubscribe === 'function') unsubscribe();
      }).catch(error => {
        console.debug('[Football News] Shared change subscription unavailable',type,String(error?.message || error));
        if (this._subscribedConnection === connection) this._subscribedConnection=null;
      });
    }
  }
  unsubscribeSharedUpdates() {
    this._subscribedConnection=null;
    for (const unsubscribe of this._subscriptions) {
      try {unsubscribe();} catch { /* HA connection was already closed */ }
    }
    this._subscriptions=[];
  }
  hasFootballContent(rows=this.leagues()) {
    const selected=this.selectedLeague === 'all' ? rows : rows.filter(l=>l.league_code===this.selectedLeague);
    return selected.some(l=>(l.fixtures||[]).length || (l.standings||[]).length);
  }
  // A transient HA/ESPN partial response must never erase last-good rows
  // received earlier in this same session. This is RAM only, NOT per-device
  // persistence; HA Store remains the durable authoritative source.
  preserveMissingFeeds(rows) {
    const previous=new Map(this.leagues().filter(l=>l.entry_id).map(l=>[l.entry_id,l]));
    return rows.map(row=>{
      const old=previous.get(row.entry_id);
      if(!old)return row;
      const next={...row,updated_at:{...alive(row.updated_at)}};
      const restored=[];
      for(const feed of ['fixtures','standings','news']) {
        if(!(next[feed]||[]).length && (old[feed]||[]).length &&
           (!next.updated_at[feed] || !row.runtime_loaded || row.attempted===false)) {
          next[feed]=old[feed];
          next.updated_at[feed]=old.updated_at?.[feed]||next.updated_at[feed];
          restored.push(feed);
        }
      }
      if(restored.length) next.cache_info={...alive(row.cache_info),
        restored_datasets:[...new Set([...(row.cache_info?.restored_datasets||[]),...restored])]};
      return next;
    });
  }
  scheduleRetry() {
    if (!this.isConnected || this._retryTimer || typeof setTimeout !== 'function') return;
    // Home Assistant's companion app can report document.hidden during initial
    // panel activation. A hidden but *empty* panel must still self-recover.
    // Stop unnecessary background requests only after data is displayed.
    const delay = Math.min(15000, 650 * (2 ** Math.min(this._retryCount++, 5)));
    this._retryTimer=setTimeout(() => {
      this._retryTimer=null;
      if (!this.isConnected) return;
      if (!document.hidden || this._needsHydration || !this.leagues().length ||
          this.error || this._registryPending) void this.load();
      // HA may mount the web component before assigning hass. Retry readiness
      // instead of leaving a blank panel until the user navigates away.
      if (!this._hass) this.scheduleRetry();
    }, delay);
  }
  async refreshLiveMatchDetail() {
    const current = this.modal;
    if (!this.isConnected || document.hidden || this._matchDetailPending ||
        current?.type !== 'match' || !current.id || current.loading || !this._hass) return;
    const fixture = this.merged().fixtures.find(f => f.id === current.id && f.league === current.league);
    const kickoff = ts(fixture?.kickoff);
    const age = kickoff ? Date.now() - kickoff : 0;
    const live = (fixture?.state === 'in' && (!kickoff || age < 21600000)) ||
      (fixture?.state === 'pre' && kickoff && age >= -120000 && age < 10800000);
    if (live) this._matchWasLiveAt = Date.now();
    // Keep the final event timeline fresh for five minutes after FT, but do
    // not repeatedly fetch historical match details just because a modal is open.
    if (!live && (!this._matchWasLiveAt || Date.now() - this._matchWasLiveAt > 300000)) return;
    this._matchDetailPending = true;
    try {
      const fresh = await this.request({type:'football_news/match',
        event_id:current.id,league:current.league});
      if (!this.isConnected || this.modal?.type !== 'match' ||
          this.modal.id !== current.id || this.modal.league !== current.league) return;
      const next = {type:'match',id:current.id,league:current.league,...alive(fresh),
        seasonRosters:current.seasonRosters,rosterLoadState:current.rosterLoadState};
      if (JSON.stringify(next) !== JSON.stringify(this.modal)) {
        const scroll = this.shadowRoot.querySelector('.modal-scroll');
        const position = scroll?.scrollTop || 0;
        this.modal = next;
        this.render();
        const updated = this.shadowRoot.querySelector('.modal-scroll');
        if (updated) updated.scrollTop = position;
      }
    } catch (error) {
      // Preserve last-good detail; HA/ESPN may be temporarily rate-limited.
      console.debug('[Football News] Live detail retry failed',String(error?.message || error));
    } finally {
      this._matchDetailPending = false;
    }
  }
  async loadMatchSquads(id,league) {
    const current=this.modal;
    if (current?.type !== 'match' || current.id !== id || current.league !== league) return;
    // Do not ask for two season squads when ESPN only sent a partial sheet.
    const teams=(current.lineups||[]).filter(t=>/^\d{1,16}$/.test(String(t.team_id||'')) &&
      (t.players||[]).filter(p=>p.starter || p.status==='starter').length >= 11 &&
      (t.players||[]).some(p=>!p.starter && p.status!=='starter'));
    if (!teams.length || !this._hass) return;
    // A current season squad is not evidence about a historical match from
    // before transfers. Compare only recent fixtures for reliability.
    const fixture=this.leagues().flatMap(l=>(l.fixtures||[]).map(f=>({...f,league:l.league_code})))
      .find(f=>String(f.id)===String(id)&&f.league===league);
    const kickoff=ts(fixture?.kickoff);
    if (!kickoff || Date.now()-kickoff > 7*86400000 || kickoff-Date.now() > 86400000) return;
    this.modal={...current,rosterLoadState:'loading'};
    this.render();
    const response = await Promise.allSettled(teams.map(t=>this.request({
      type:'football_news/match_roster',team_id:String(t.team_id),league})));
    if (this.modal?.type!=='match' || this.modal?.id!==id || this.modal?.league!==league) return;
    const seasonRosters={...this.modal.seasonRosters};
    response.forEach((result,index)=>{
      if(result.status==='fulfilled' && Array.isArray(result.value?.players) && result.value.players.length)
        seasonRosters[teams[index].team_id]=result.value.players;
    });
    this.modal={...this.modal,seasonRosters,rosterLoadState:'done'};
    this.render();
  }
  foldName(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
  }
  fixtureTeamNames() {
    const names = new Set();
    for (const match of this.merged().fixtures) {
      if (match.home?.name) names.add(match.home.name);
      if (match.away?.name) names.add(match.away.name);
    }
    for (const team of (this.teamCache[this.selectedLeague]?.teams || [])) {
      if (team.name) names.add(team.name);
    }
    return [...names].sort((a,b)=>a.localeCompare(b, 'vi'));
  }
  updateTeamSuggestions() {
    const host = this.shadowRoot.querySelector('[data-fixture-suggestions]');
    if (!host) return;
    const term = this.foldName(this.fixtureSearch);
    const rows = term.length ? this.fixtureTeamNames().filter(name=>this.foldName(name).includes(term)).slice(0,8) : [];
    host.innerHTML = rows.map(name=>`<button type="button" role="option" data-fixture-suggestion="${esc(name)}">${esc(name)}</button>`).join('');
    host.hidden = !rows.length;
  }
  updateFixtureVisibility() {
    const query = this.foldName(this.fixtureSearch);
    this.shadowRoot.querySelectorAll('[data-fixture-card]').forEach(card=>{
      card.hidden=!!query && !this.foldName(card.dataset.fixtureCard).includes(query);
    });
  }
  fixtureRounds(items) {
    const groups=new Map();
    for(const f of items) {
      const num=Number(f.round);
      const date=new Date(f.kickoff);
      if(!Number.isFinite(date.getTime()))continue;
      const monday=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()));
      monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
      // Round numbers are league-specific. Mixing competition round 10 with
      // another competition's round 10 under 'all' hides real fixtures.
      const groupByRound=this.selectedLeague!=='all'&&Number.isInteger(num)&&num>0;
      const key=groupByRound?`r${num}`:`w${monday.toISOString().slice(0,10)}`;
      if(!groups.has(key))groups.set(key,{key,number:groupByRound?num:null,date:f.kickoff,fixtures:[]});
      groups.get(key).fixtures.push(f);
    }
    return [...groups.values()].sort((a,b)=>ts(a.date)-ts(b.date));
  }
  roundFixtureMarkup(items) {
    const rounds=this.fixtureRounds(items);
    if(!rounds.length)return '';
    const now=Date.now();
    let index=rounds.findIndex(r=>r.fixtures.some(f=>f.state!=='post'&&ts(f.kickoff)>=now-86400000));
    if(index<0)index=rounds.length-1;
    if(this.roundIndex!==null)index=Math.max(0,Math.min(rounds.length-1,this.roundIndex));
    this.roundIndex=index;
    const current=rounds[index];
    const label=current.number?`Vòng ${current.number}`:`Đợt ngày ${this.date(current.date)}`;
    const query=this.fixtureSearch.trim().toLocaleLowerCase();
    const knownTotal = ROUND_TOTALS[this.selectedLeague];
    const roundText = current.number ? `Vòng ${current.number}/${knownTotal || '?'}` : label;
    const rest = current.number ? '' : ` <small>(${index+1}/${rounds.length} đợt có dữ liệu)</small>`;
    return `<div class="round-navigation"><button data-round-prev ${index===0?'disabled':''} aria-label="Vòng trước">‹</button><strong>${esc(roundText)}${rest}</strong><button data-round-next ${index===rounds.length-1?'disabled':''} aria-label="Vòng tiếp">›</button></div><label class="fixture-search-label" for="fn-fixture-search">Tìm lịch theo tên đội</label><div class="fixture-search-wrap"><input id="fn-fixture-search" data-fixture-search class="team-search" type="search" autocomplete="off" placeholder="Nhập tên đội bóng…" value="${esc(this.fixtureSearch)}"><div class="fixture-autocomplete" data-fixture-suggestions role="listbox" hidden></div></div>${this.matches(current.fixtures.filter(f=>!query||this.foldName(`${f.home?.name||''} ${f.away?.name||''} ${f.home?.short_name||''} ${f.away?.short_name||''}`).includes(this.foldName(query))))}${query?'<p class="muted">Chọn gợi ý để chuyển đến đợt có trận của đội, hoặc dùng ‹ › xem các đợt khác.</p>':''}`;
  }
  async loadFixturesMonth({cachedOnly=false} = {}) {
    if(!this.isConnected || !this._hass || !this.leagues().length) return;
    const league=this.selectedLeague, month=this.monthValue;
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return;
    const key=`${league}|${month}`;
    // Always show the server snapshot while the more detailed calendar is
    // loading. Do not persist an independent browser/device data cache.
    const snapshotRows=this.merged().fixtures.filter(f=>typeof f.kickoff==='string' &&
      f.kickoff.slice(0,7)===month);
    const prior=this.monthData?.league===league&&this.monthData?.month===month?
      this.monthData:null;
    const retained=prior?.fixtures?.length?prior.fixtures:snapshotRows;
    const requestId=++this._monthRequestId;
    if(cachedOnly)this._monthPrefetchedKey=key;
    this.monthData={league,month,loading:true,fixtures:retained,
      source:prior?.source||'server_snapshot',errors:[],partial:false};
    this.diagnostic('fixtures_month_start',`league=${league} month=${month} cached_only=${cachedOnly} visible=${retained.length}`);
    this.render();
    try {
      const result=await this.request({type:'football_news/fixtures_month',
        league,month,...(cachedOnly?{cached_only:true}:{})},cachedOnly?34000:60000);
      if(requestId!==this._monthRequestId || !this.isConnected ||
          this.selectedLeague!==league || this.monthValue!==month)return;
      if(!Array.isArray(result?.fixtures))throw new Error('Phản hồi lịch thi đấu không hợp lệ');
      // An empty or partial upstream result must not erase the HA Store's
      // already visible matches. Label retained content as cached, not live.
      const keepSnapshot=!result.fixtures.length && retained.length;
      this.monthData={...result,league,month,loading:false,
        fixtures:keepSnapshot?retained:result.fixtures,
        source:keepSnapshot?'server_snapshot':result.source||'unknown',
        partial:!!result.partial||!!keepSnapshot};
      this.scheduleTeamLogoDiscovery(this.monthData.fixtures);
      this.diagnostic('fixtures_month_success',`league=${league} month=${month} `+
        `matches=${this.monthData.fixtures.length} source=${this.monthData.source} `+
        `partial=${this.monthData.partial} errors=${(this.monthData.errors||[]).length} `+
        `details=${(this.monthData.errors||[]).slice(0,2).join(' | ').slice(0,360)}`);
      // Only an empty first request without an available HA snapshot may
      // fetch ESPN automatically, and never during the 120-second HA grace.
      if(cachedOnly && !this.monthData.fixtures.length && !this._espnWaitSeconds &&
          this.leagues().some(row=>row.runtime_loaded)) {
        this.render();
        void this.loadFixturesMonth();
        return;
      }
    } catch(error) {
      if(requestId!==this._monthRequestId || !this.isConnected ||
          this.selectedLeague!==league || this.monthValue!==month)return;
      const reason=String(error?.message||error).slice(0,440);
      this.diagnostic('fixtures_month_failed',`league=${league} month=${month} reason=${reason}`);
      this.monthData={league,month,fixtures:retained,loading:false,
        source:'server_snapshot',partial:true,error:!retained.length,message:reason,
        errors:retained.length?[reason]:[]};
    }
    this.render();
  }
  // The coordinator's short live window is deliberately distinct from the
  // full monthly calendar in HA Store. Restore the month on overview visits
  // rather than mistakenly interpreting missing coordinator fixtures as an
  // empty favourite-team schedule. Requests are lazy and league-scoped.
  async loadOverviewCalendar(league=this.previewLeague()?.league_code) {
    if (!league || league==='all' || this.tab!=='overview' ||
        // No background data traffic while the WebView is hidden.
        (typeof document!=='undefined' && document.hidden) ||
        !this.isConnected || !this._hass || !this.leagues().some(l=>l.league_code===league)) return;
    const now=new Date();
    const monthAt=offset=>{
      const date=new Date(now.getFullYear(),now.getMonth()+offset,1);
      return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;
    };
    // Two months allow next-match cards to span a month boundary. Each
    // request first reads HA Store; a missing month is fetched on demand.
    for(const month of [monthAt(0),monthAt(1)]) {
      if (this.tab!=='overview' || !this.isConnected || this.previewLeague()?.league_code!==league) return;
      const key=`${league}|${month}`;
      const prior=this.overviewMonthCache[key];
      if (prior?.loading || (prior?.checkedAt && !(
          prior.deferred && this._espnWaitSeconds===0) &&
          Date.now()-prior.checkedAt < (prior?.error?300000:1800000))) continue;
      this.overviewMonthCache[key]={...prior,loading:true,error:false};
      const receive=async cached_only=>await this.request({
        type:'football_news/fixtures_month',league,month,...(cached_only?{cached_only:true}:{})
      },cached_only?15000:60000);
      try {
        let result=await receive(true);
        if(!Array.isArray(result?.fixtures)) throw new Error('Invalid HA monthly calendar');
        const validRows=rows=>rows.filter(f=>f && f.league===league &&
          typeof f.kickoff==='string' && f.kickoff.slice(0,7)===month);
        const deferred=!validRows(result.fixtures).length && this._espnWaitSeconds>0;
        // Preserve the 120-second cache-first window after HA startup.
        // The on-demand fallback is only attempted once that expires.
        if(!deferred && !validRows(result.fixtures).length) result=await receive(false);
        if(!Array.isArray(result?.fixtures)) throw new Error('Invalid monthly calendar');
        // Reject other leagues and months even if a misbehaving provider sends
        // them in a valid WebSocket envelope. Never cross-pollinate clubs.
        const received=validRows(result.fixtures);
        const previous=prior?.fixtures||[];
        const fixtures=received.length?received:previous;
        this.overviewMonthCache[key]={loading:false,checkedAt:Date.now(),fixtures,
          source:result.source||'ha_store',error:false,deferred};
        this.scheduleTeamLogoDiscovery(fixtures);
        this.diagnostic('overview_month_ready',`league=${league} month=${month} `+
          `matches=${fixtures.length} source=${result.source||'unknown'}`);
      } catch(error) {
        this.overviewMonthCache[key]={loading:false,checkedAt:Date.now(),
          fixtures:prior?.fixtures||[],error:true};
        this.diagnostic('overview_month_failed',`league=${league} month=${month} `+
          `error=${String(error?.message||error).slice(0,190)}`);
      }
      if(this.isConnected && this.tab==='overview') this.render();
    }
  }
  // ESPN and the independent FPL schedule use different team IDs. Match
  // favourites by exact ID OR unambiguous canonical name within the selected
  // competition. Never rewrite FPL IDs into ESPN IDs.
  clubIsTeam(club,team) {
    if(!club || !team)return false;
    if(club.id!=null && team.id!=null && String(club.id)===String(team.id))return true;
    const a=fnTeamNameKey(club.name),b=fnTeamNameKey(team.name);
    return Boolean(a && b && a===b);
  }
  // One lazy WS read per viewed league. The HA server owns the durable
  // logo index; a browser only keeps the latest response during this visit.
  async loadTeamLogos(league, fixtures=[]) {
    if (!league || league==='all' || !this.isConnected || !this._hass ||
        !this.leagues().some(l=>l.league_code===league) ||
        this._logoPending.has(league)) return;
    const source=(this.data.leagues||[]).find(l=>l.league_code===league)||{};
    const names=[];
    const add=team=>{if(team?.name && typeof team.name==='string')names.push(team.name.slice(0,100));};
    // Prioritize currently visible month/live teams before old coordinator
    // rounds. Previously the 200-name limit could exclude visible cup clubs.
    for(const match of (fixtures||[]).slice(0,120)){add(match.home);add(match.away);}
    for(const row of source.standings||[])add(row);
    for(const match of (source.fixtures||[]).slice(0,100)){add(match.home);add(match.away);}
    for(const club of this.favouriteClubsForLeague(league)||[])add(club);
    const wanted=[...new Set(names)].slice(0,200);
    if (!wanted.length) return;
    const normalized = new Set(wanted.map(fnTeamNameKey).filter(Boolean));
    const old=this.logoCache[league];
    if (old && Date.now()-old.checkedAt < (old.error?300000:1800000) &&
        [...normalized].every(key=>old.requested?.has(key))) return;
    this._logoPending.add(league);
    try {
      const result=await this.request({type:'football_news/team_logos',league,names:wanted},37000);
      if(result?.league!==league || !result.logos || typeof result.logos!=='object')
        throw Error('Invalid team logo index');
      const merged={...(old?.logos||{})};
      for(const [key,url] of Object.entries(result.logos)) {
        if (key===fnTeamNameKey(key)) {
          const safe=fnESPNTeamLogo(url);
          if(safe) merged[key]=safe;
        }
      }
      this.logoCache[league]={logos:merged,checkedAt:Date.now(),requested:normalized};
      this.diagnostic('team_logos_ready',`league=${league} logos=${result.found}/${result.total} source=${result.source} missing=${(result.missing||[]).slice(0,6).join(',')}`);
    }catch(err){
      this.logoCache[league]={logos:old?.logos||{},checkedAt:Date.now(),
        requested:normalized,error:true};
      this.diagnostic('team_logos_failed',`league=${league} cause=${String(err?.message||err).slice(0,150)}`);
    }finally{
      this._logoPending.delete(league);
      if(this.isConnected) this.render();
    }
  }
  scheduleTeamLogoDiscovery(fixtures=[]) {
    if (typeof setTimeout !== 'function' ||
        (typeof document !== 'undefined' && document.hidden)) return;
    if (this._logoRefreshTimer) clearTimeout(this._logoRefreshTimer);
    this._logoRefreshTimer=setTimeout(()=>{
      this._logoRefreshTimer=null;
      if (this.isConnected && this._hass &&
          (typeof document==='undefined' || !document.hidden))
        this.loadVisibleTeamLogos(fixtures);
    }, 1600);
  }
  async loadVisibleTeamLogos(fixtures=[]) {
    const groups=new Map();
    for(const match of (fixtures||[]).slice(0,90)) {
      if(!match?.league)continue;
      if(!groups.has(match.league))groups.set(match.league,[]);
      groups.get(match.league).push(match);
    }
    if(this.selectedLeague!=='all' && !groups.has(this.selectedLeague))
      groups.set(this.selectedLeague,[]);
    // A user may configure more than nine leagues. Process all *visible*
    // competitions in bounded batches without a network burst or HA startup IO.
    const entries=[...groups.entries()];
    for(let start=0;start<entries.length;start+=3) {
      if(!this.isConnected || !this._hass) break;
      await Promise.allSettled(entries.slice(start,start+3).map(([league,items])=>
        this.loadTeamLogos(league,items)));
    }
  }
  resolveFixtureTeam(league, team) {
    if(!team || typeof team!=='object')return team;
    const direct=fnESPNTeamLogo(team.logo||team.team_logo||'');
    if(direct)return {...team,logo:direct};
    const key=fnTeamNameKey(team.name||team.short_name);
    const inStore=fnESPNTeamLogo(this.logoCache?.[league]?.logos?.[key]||'');
    if(inStore)return {...team,logo:inStore};
    const source=(this.data.leagues||[]).find(row=>row.league_code===league)||{};
    const candidates=[...(source.standings||[]),...(this.teamCache[league]?.teams||[])];
    for(const fixture of source.fixtures||[]) {
      if(['fpl_mirror','open_matchday'].includes(fixture?.source))continue;
      if(fixture.home)candidates.push(fixture.home);
      if(fixture.away)candidates.push(fixture.away);
    }
    const id=String(team.id||'');
    const byId=id?candidates.filter(item=>String(item?.id||'')===id && fnESPNTeamLogo(item?.logo)):[];
    const byName=key?candidates.filter(item=>fnTeamNameKey(item?.name)===key && fnESPNTeamLogo(item?.logo)):[];
    const found=byId.length?byId:byName;
    const distinct=[...new Set(found.map(item=>fnESPNTeamLogo(item.logo)))];
    return distinct.length===1 ? {...team,logo:distinct[0]} : {...team,logo:''};
  }
  enrichFixture(f,league=f?.league||this.previewLeague()?.league_code) {
    if(!f || !league)return f;
    return {...f,home:this.resolveFixtureTeam(league,f.home),
      away:this.resolveFixtureTeam(league,f.away)};
  }
  overviewCalendarGames(active) {
    const league=active.league_code;
    const games=(active.fixtures||[]).map(f=>({...f,league,league_name:active.name}));
    for(const [key,value] of Object.entries(this.overviewMonthCache)) {
      if(!key.startsWith(`${league}|`))continue;
      for(const item of value?.fixtures||[]) {
        if(!item?.id || !item?.kickoff || item.league!==league ||
           !key.endsWith(item.kickoff.slice(0,7)))continue;
        // If ESPN and FPL both describe the same match, prefer the native
        // ESPN event for live status, statistics, notifications and details.
        const duplicate=games.some(existing=>String(existing.id)===String(item.id) ||
          (this.clubIsTeam(existing.home,item.home) &&
           this.clubIsTeam(existing.away,item.away) &&
           Math.abs(ts(existing.kickoff)-ts(item.kickoff))<12*3600000));
        if(!duplicate)games.push({...item,league,league_name:active.name});
      }
    }
    return games.map(f=>this.enrichFixture(f,league));
  }
  async chooseView(tab) {
    if (!VIEW_KEYS.includes(tab)) return;
    this.tab=tab;
    this.roundIndex=null;
    this.modal=null;
    this._matchWasLiveAt = 0;
    if (tab === 'clubs' && this.selectedLeague === 'all' && this.leagues().length)
      this.selectedLeague=this.clubsLeagueDefault();
    void this.saveUIState({tab:this.tab,league:this.selectedLeague});this.render();
    if (['overview','fixtures','live','table','clubs'].includes(tab))
      this.scheduleTeamLogoDiscovery(this.merged().fixtures);
    if (tab === 'clubs') { await this.loadTeams(); void this.loadFavouriteClubBriefs(); }
    if (tab === 'fixtures' && this.leagues().length) void this.loadFixturesMonth({cachedOnly:true});
    if (tab === 'live') void this.loadLiveNow();
    if (tab === 'overview') {void this.loadOverviewCalendar();void this.loadFavouriteForm();}
    if (tab === 'leaders' || tab === 'table' || tab === 'overview') await this.loadLeaders(this.previewLeague()?.league_code);
  }
  async chooseLeague(code) {
    if (code !== 'all' && !this.leagues().some(l=>l.league_code===code)) return;
    this.selectedLeague=(this.tab==='clubs' && code==='all' && this.leagues().length)
      ? this.clubsLeagueDefault() : code;
    this.roundIndex=null;
    this._searchTeam='';
    void this.saveUIState({tab:this.tab,league:this.selectedLeague});this.render();
    if (['overview','fixtures','live','table','clubs'].includes(this.tab))
      this.scheduleTeamLogoDiscovery(this.merged().fixtures);
    if(this.tab==='fixtures' && this.leagues().length) void this.loadFixturesMonth({cachedOnly:true});
    if(this.tab==='live') void this.loadLiveNow({force:true});
    if(this.tab==='clubs') {await this.loadTeams();void this.loadFavouriteClubBriefs();}
    if(this.tab==='overview') {void this.loadOverviewCalendar();void this.loadFavouriteForm();}
    if(['leaders','table','overview'].includes(this.tab)) await this.loadLeaders(this.previewLeague()?.league_code);
  }
  // HA's custom-panel host owns the authenticated hass object. On a cold
  // Android WebView launch the host may finish bootstrapping after this element
  // has been created, without another property assignment reaching the child.
  // Recover ONLY from the real same-page ha-panel-custom owner (never cookies,
  // tokens, browser-side caches, or a new session).
  // When HA creates <football-news-panel> before its module finishes loading,
  // it can set element.hass as an OWN data property on the un-upgraded tag.
  // An own property shadows the prototype's `set hass` even after custom
  // element upgrade. That precisely explains a host_hass_recovered event
  // followed by no_ha_session, without any intervening hass_updated event.
  // Migrate that value to our internal session, then remove the shadow so
  // subsequent HA property updates invoke the setter normally.
  adoptPreUpgradeHass() {
    const descriptor = Object.getOwnPropertyDescriptor(this, 'hass');
    if (!descriptor) return false;
    let injected;
    try {
      injected = 'value' in descriptor ? descriptor.value : descriptor.get?.call(this);
    } catch { injected = undefined; }
    const cleared = Reflect.deleteProperty(this, 'hass');
    this.diagnostic('hass_shadow_detected', `cleared=${cleared} socket=${Boolean(injected?.connection)}`);
    // Use the implementation directly even if a third-party host installed an
    // unconfigurable own property that cannot be removed.
    if (injected !== undefined && (injected !== this._hass ||
        this._observedConnection !== (injected?.connection || null)))
      this.updateHass(injected);
    return true;
  }
  recoverHassFromHost() {
    this.adoptPreUpgradeHass();
    const host = this.closest?.('ha-panel-custom');
    const candidate = host?.hass;
    if (!candidate) return Boolean(this._hass);
    const usable = typeof candidate.callWS === 'function' ||
      typeof candidate.connection?.sendMessagePromise === 'function';
    if (!usable) return Boolean(this._hass);
    if (candidate !== this._hass || this._observedConnection !== (candidate.connection || null)) {
      this.diagnostic('host_hass_recovered', `socket=${Boolean(candidate.connection)}`);
      this.updateHass(candidate);
    }
    return Boolean(this._hass);
  }
  // The official HA custom-panel API accepts either individual properties or
  // a setProperties({hass, narrow, ...}) batch. Support both delivery paths.
  setProperties(properties) {
    if (!properties || typeof properties !== 'object') return;
    this.adoptPreUpgradeHass();
    if (Object.prototype.hasOwnProperty.call(properties, 'hass'))
      this.updateHass(properties.hass);
    if (Object.prototype.hasOwnProperty.call(properties, 'narrow'))
      this.narrow = properties.narrow;
    if (Object.prototype.hasOwnProperty.call(properties, 'route'))
      this.route = properties.route;
    if (Object.prototype.hasOwnProperty.call(properties, 'panel'))
      this.panel = properties.panel;
  }
  haConnectionDiagnostic() {
    if (this._hass) return this.locale === 'vi' ?
      'đang chờ phản hồi WebSocket' : 'awaiting WebSocket response';
    const host=this.closest?.('ha-panel-custom');
    if (host?.hass) return this.locale === 'vi' ?
      'vùng chứa HA đã có kết nối, đang đồng bộ vào Football News' :
      'HA host connected; waiting for the panel bridge';
    return this.locale === 'vi' ?
      'chưa nhận được phiên kết nối HA (không phải thông báo từ chối quyền)' :
      'HA session not yet received (this is not a permission denial)';
  }
  get hass() { return this._hass; }
  set hass(hass) { this.updateHass(hass); }
  updateHass(hass) {
    const firstAssignment = !this._hass && !!hass;
    // HA sometimes mutates the same hass object while replacing its socket.
    // Comparing against this._hass.connection misses that transition.
    const nextConnection = hass?.connection || null;
    const changed = !!this._hass && this._observedConnection !== nextConnection;
    this._observedConnection = nextConnection;
    this._hass = hass;
    if (firstAssignment || changed || !hass)
      this.diagnostic('hass_updated', `first=${firstAssignment} socket_changed=${changed} socket=${Boolean(nextConnection)}`);
    if (changed) {
      // A request on the old WebSocket may never resolve. Release its lock
      // immediately and reject late results from the disconnected session.
      this._connectionEpoch++;
      this._loading = false;
      this._syncPending = false;
      this.unsubscribeSharedUpdates();
      this._retryCount = 0;
      this._lastAttempt = 0;
      // New HA socket after Android Companion login/reconnect must receive
      // its own fast first-paint request. The old connection may be dead.
      this._fastBootstrapDone = false;
    }
    if (this.isConnected) this.subscribeSharedUpdates();
    // The first render may have happened before HA injected hass. Without an
    // immediate repaint the old "no HA session" text persists throughout a
    // pending WS request, incorrectly implying an actual permission denial.
    if (this.isConnected && (firstAssignment || changed || !hass)) this.render();
    // HA can assign hass *after* connectedCallback or replace the socket
    // while a previous request is still awaiting its result. Never lose
    // either transition because the in-flight loading mutex is held.
    if (this.isConnected && this._loading && (firstAssignment || changed))
      this._syncPending = true;
    if (this.isConnected && !this._loading &&
        (firstAssignment || changed || Date.now() - this._lastAttempt >
        ((this._showingCached || this.error || !this.leagues().length) ? 3000 : 60000)))
      void this.load();
  }
  set narrow(narrow) { this._narrow = Boolean(narrow); }
  connectedCallback() {
    this.diagnostic('panel_connected', `hass=${Boolean(this._hass)}`);
    this.render();
    // Prefer the already-authenticated custom-panel host on the FIRST visit;
    // never wait for a sidebar round trip to trigger the hass setter.
    this.recoverHassFromHost();
    this.subscribeSharedUpdates();
    if (this._hass) void this.load();
    else this.scheduleRetry(); // HA can mount the panel before injecting hass.
    document.addEventListener?.('visibilitychange', this._onVisibility);
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this._onOnline);
      window.addEventListener('pageshow', this._onOnline);
    }
    // Keep polling while native config entries are being installed, but avoid
    // frequent traffic once feeds become available (WS reads are HA-local).
    this._timer = setInterval(() => {
      this.recoverHassFromHost();
      if (this._loading) {
        // A suspended mobile WebView may lose its request timeout callback.
        // Recovery must not depend on navigating away from the sidebar.
        if ((this._needsHydration || !this.leagues().length) &&
            Date.now()-this._lastAttempt>17000) void this.load({force:true});
        return;
      }
      const rows=this.leagues();
      // Throttle a background *hydrated* dashboard, not the first empty view.
      if (document.hidden && rows.length && !this.error &&
          !this._registryPending && !this._needsHydration) return;
      const hydrating=this._needsHydration || !rows.length;
      const hasLive=rows.some(l=>(l.fixtures||[]).some(f=>f.state==='in'));
      // Never hammer HA when only orphaned read-only disk snapshots exist.
      // Live loaded entries still receive HA update events promptly.
      const savedOnly=rows.length && rows.every(l=>l.entry_state==='saved_cache_without_entry');
      const interval= savedOnly ? 60000 : hydrating ? (rows.length ? 15000 : 8000) :
        (hasLive ? 25000 : 60000);
      if(Date.now()-this._lastAttempt >= interval) void this.load();
    }, 5000);
    this._matchDetailTimer = setInterval(() => {void this.refreshLiveMatchDetail();}, 15000);
  }
  disconnectedCallback() {
    this.diagnostic('panel_disconnected', `loading=${this._loading}`);
    this.unsubscribeSharedUpdates();
    clearInterval(this._timer);
    clearInterval(this._matchDetailTimer);
    if (this._retryTimer) clearTimeout(this._retryTimer);
    if (this._espnGraceTimer) clearTimeout(this._espnGraceTimer);
    this._espnGraceTimer = null;
    if (this._toastTimer) clearTimeout(this._toastTimer);
    if (this._logoRefreshTimer) clearTimeout(this._logoRefreshTimer);
    this._logoRefreshTimer = null;
    if (this._liveTimer) clearTimeout(this._liveTimer);
    this._toastTimer = null;
    this._liveTimer = null;
    this._retryTimer=null;
    document.removeEventListener?.('visibilitychange', this._onVisibility);
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this._onOnline);
      window.removeEventListener('pageshow', this._onOnline);
    }
  }
  t(key) {return FN_WORDS[this.locale]?.[key] || FN_WORDS.vi[key] || key;}
  date(iso) {
    const parsed = ts(iso);
    if (!parsed) return this.t('unknown');
    try {
      return new Intl.DateTimeFormat(this.locale === 'vi' ? 'vi-VN' : 'en-GB', {
        timeZone: this._hass?.config?.time_zone || undefined,
        day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false,
      }).format(parsed);
    } catch {return new Date(parsed).toLocaleString();}
  }
  leagues() {return Array.isArray(this.data.leagues) ? this.data.leagues : [];}
  prefs() {return alive(this.data.preferences);}
  clubsLeagueDefault() {
    const saved = new Set((this.prefs().clubs||[]).map(club=>club.league));
    return this.leagues().find(row=>saved.has(row.league_code))?.league_code ||
      this.leagues()[0]?.league_code || 'all';
  }
  clubsForSelectedLeague() {
    return this.selectedLeague==='all' ? [] :
      (this.prefs().clubs||[]).filter(club=>club.league===this.selectedLeague);
  }
  entries() {return this.leagues().filter(l => this.selectedLeague === 'all' || l.league_code === this.selectedLeague);}
  previewLeague() {
    const leagues = this.entries();
    const favourites = this.prefs().clubs || [];
    if (this.selectedLeague !== 'all') return leagues[0] || null;
    return leagues.find(l=>favourites.some(c=>c.league===l.league_code)) ||
      leagues.find(l=>(l.standings||[]).length && (l.fixtures||[]).length) ||
      leagues.find(l=>(l.standings||[]).length) ||
      leagues.find(l=>(l.fixtures||[]).length) || leagues[0] || null;
  }
  merged() {
    const leagues = this.entries();
    const fixtures = [], news = [];
    const newsIds = new Set();
    for (const league of leagues) {
      for (const match of (league.fixtures || [])) fixtures.push({...match, league:league.league_code, league_name:league.name});
      for (const item of (league.news || [])) {
        if (!newsIds.has(item.url)) {newsIds.add(item.url); news.push({...item, league:league.league_code});}
      }
    }
    news.sort((a,b) => ts(b.published)-ts(a.published));
    const favourites = this.prefs().clubs || [];
    const favouriteTeams = new Set(favourites.map(c => `${c.league}:${c.id}`));
    const isFavourite = f => favouriteTeams.has(`${f.league}:${f.home?.id}`) || favouriteTeams.has(`${f.league}:${f.away?.id}`);
    const sorted = fixtures.sort((a,b) => ts(a.kickoff)-ts(b.kickoff));
    return {fixtures:sorted, news, standings:leagues.length === 1 ? (leagues[0].standings || []) : [],
      favouriteFixtures:sorted.filter(isFavourite)};
  }
  async request(message, timeoutMs=12000, direct=false) {
    // HA 2026 shared WebSocket; legacy callWS remains supported.
    let pending;
    // Home Assistant's public hass.callWS facade follows the active frontend
    // connection. Prefer it over the lower-level connection object, whose
    // identity may be stale during an Android Companion reconnect.
    if (direct && typeof this._hass?.connection?.sendMessagePromise === 'function')
      pending = this._hass.connection.sendMessagePromise(message);
    else if (typeof this._hass?.callWS === 'function') pending = this._hass.callWS(message);
    else if (typeof this._hass?.connection?.sendMessagePromise === 'function')
      pending = this._hass.connection.sendMessagePromise(message);
    else throw new Error('WebSocket không khả dụng trong Home Assistant panel');
    if (typeof setTimeout !== 'function') return pending;
    // Prevent an unresolved first request from locking _loading forever.
    let timer;
    try {return await Promise.race([pending,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new Error(`WebSocket timeout (${timeoutMs}ms)`)),timeoutMs);
    })]);}
    finally {if (timer && typeof clearTimeout === 'function') clearTimeout(timer);}
  }
  // On the very first panel open a stale hass.callWS facade may hang while
  // the host's current connection is already usable. Try that connection (or
  // a fresh disk read) automatically WITHOUT navigating out and back in.
  firstDiskRequest(message) {
    const primary = this.request(message, 10300);
    if (typeof setTimeout !== 'function') return primary;
    let timer, cancelled = false;
    const fallback = new Promise((resolve, reject) => {
      timer = setTimeout(() => {
        if (cancelled) return;
        this.diagnostic('ws_first_slow', `trace=${message.trace_id} retry_via=ha_connection`);
        // Independent HA ping pinpoints an unresponsive socket versus a
        // stalled Football News command. Never include tokens in diagnostics.
        void this.request({type:'ping'}, 2200, true).then(() =>
          this.diagnostic('ha_ping_ok', `trace=${message.trace_id}`), error =>
          this.diagnostic('ha_ping_failed', `trace=${message.trace_id} ` +
            String(error?.message||error).slice(0,100)));
        const other = {type:'football_news/data',store_refresh:true,
          trace_id:`${message.trace_id}-r`};
        Promise.resolve().then(() => this.request(other, 14000, true)).then(resolve,reject);
      }, 5200);
    });
    return (async () => {
      try {
        // Promise.any accepts the first successful response. Failure of an old
        // socket will not prevent a new socket from providing HA Store data.
        return await Promise.any([primary, fallback]);
      } catch (error) {
        throw new Error(`First-open WebSocket failed: ${String(error?.errors?.[0]?.message || error?.message || error)}`);
      } finally {
        cancelled = true;
        clearTimeout(timer);
      }
    })();
  }
  async load({force=false} = {}) {
    if (!this.isConnected) return;
    // Obtain HA's existing authenticated session on the same page before
    // rejecting the request; this also makes the manual Store button work.
    this.recoverHassFromHost();
    // The manual recovery button and socket/page activation must be able to
    // supersede a hung read. The old response is ignored by its epoch guard.
    if (force) {
      this._connectionEpoch++;
      this._loading=false;
      this._syncPending=false;
      this._fastBootstrapDone=false;
      if (this._retryTimer) {clearTimeout(this._retryTimer);this._retryTimer=null;}
    }
    if (this._loading) return;
    if (!this._hass) {
      this.diagnostic('no_ha_session', 'waiting_for_host');
      this.scheduleRetry(); return;
    }
    this._loading = true;
    const connectionEpoch = this._connectionEpoch;
    this._lastAttempt = Date.now();
    const trace = `${this._diagSession}-${++this._diagSequence}`;
    this._lastTrace = trace;
    this.diagnostic('ws_start', `trace=${trace} force=${force} fast=${!this._fastBootstrapDone} ` +
      `hass=${Boolean(this._hass)} socket=${Boolean(this._hass?.connection)}`);
    try {
      // First paint reads shared HA Store before coordinator RAM. Both
      // browser reload and Android Companion reopen receive the same saved
      // snapshot; a later full read restores account-specific preferences.
      const fast = !this._fastBootstrapDone;
      const refreshFromDisk = force;
      let data;
      try {
        const message = {type:'football_news/data',trace_id:trace,
          ...(fast?{fast:true}:{}),...(refreshFromDisk?{store_refresh:true}:{})};
        data = fast && !this.leagues().length ? await this.firstDiskRequest(message) :
          await this.request(message, fast ? 10500 : 14500);
      } catch (error) {
        // Mixed-version Home Assistant frontends may keep an older backend
        // active briefly after updating. Retry the original command rather
        // than requiring the user to leave the sidebar and enter again.
        if (!fast || !/unknown_command|invalid_format|extra keys|not allowed|unknown.*fast/i.test(String(error?.message||error))) throw error;
        this.diagnostic('ws_legacy_retry', `trace=${trace} error=${String(error?.message||error).slice(0,90)}`);
        data = await this.request({type:'football_news/data'},16000);
      }
      if (connectionEpoch !== this._connectionEpoch || !this.isConnected) return;
      if (!Array.isArray(data?.leagues)) throw new Error('Phản hồi WebSocket thiếu danh sách giải đấu');
      this.diagnostic('ws_success', `trace=${trace} ms=${Date.now()-this._lastAttempt} ` +
        `backend=${data.backend_version||'unknown'} leagues=${data.leagues.length} ` +
        `disk=${data.cache_source||'none'} ready=${data.diagnostic_trace?.ready_leagues??'?'} ` +
        `pending=${Boolean(data.recovery_status?.store_pending)}`);
      this._fastBootstrapDone = true;
      this._receivedSnapshot = true;
      this._serverVersion = data.backend_version || '';
      this._serverStatus = data.recovery_status || null;
      this._serverDiagnostic = data.diagnostic_trace || null;
      this._cacheState = data.cache_state || 'restoring';
      this._cacheSource = data.cache_source || 'none';
      // An unfinished HA Store read must get an immediate second WS attempt.
      // Relying only on setTimeout can strand an Android Companion hidden
      // WebView until the user exits the dashboard and opens it again.
      if (fast && data.recovery_status?.store_pending &&
          !this.hasFootballContent(data.leagues)) this._syncPending = true;
      if (data.recovery_status?.store_pending) {
        this.diagnostic('storage_still_reading', `trace=${trace} ` +
          `saved=${data.recovery_status?.store_restored??0} native=${data.recovery_status?.native_entries??0}`);
      }
      this._espnWaitSeconds = Math.max(0, Number(data.espn_wait_seconds) || 0);
      this._espnReadyAt = Date.now() + this._espnWaitSeconds * 1000;
      // The backend restores cache before requesting new ESPN data. Optional
      // player/history endpoints are also deferred: a panel visit must not
      // secretly start additional ESPN requests during this two-minute window.
      if (this._espnWaitSeconds > 0 && !this._espnGraceTimer && typeof setTimeout==='function') {
        this._espnGraceTimer=setTimeout(() => {
          this._espnGraceTimer=null;
          if (!this.isConnected) return;
          void this.load();
          const league=this.previewLeague()?.league_code;
          if (league && ['overview','leaders','table'].includes(this.tab)) void this.loadLeaders(league);
          if (this.tab==='overview') {void this.loadOverviewCalendar(league);void this.loadFavouriteForm(league);}
          if (this.tab==='fixtures' && !this.monthData?.fixtures?.length)
            void this.loadFixturesMonth();
          if (this.tab==='clubs') {
            if (this.selectedLeague!=='all') void this.loadTeams();
            void this.loadFavouriteClubBriefs();
          }
        }, Math.min(125000, this._espnWaitSeconds * 1000 + 1200));
      }
      if (this._serverVersion && this._serverVersion !== '2026.12.07.1') {
        console.warn('[Football News] Frontend/backend mismatch:', '2026.12.07.1', this._serverVersion);
      }
      // HA can dispatch its custom panel before config entries have been
      // restored. Probe a few times before showing the real empty-setup guide.
      // A cached competition is never erased by an empty transient registry.
      if (!data.leagues.length) {
        this._emptyResponses++;
        if (!this._emptySince) this._emptySince = Date.now();
        const recentlyConfigured = this._registryEverReady && this.leagues().length;
        const stillStarting = data.startup_pending === true ||
          Number(data.configured_count) > 0 || data.recovery_status?.store_pending ||
          data.recovery_status?.recovery_pending || this._emptyResponses < 4 ||
          Date.now() - this._emptySince < 9000;
        if (recentlyConfigured || stillStarting) {
          this._registryPending = true;
          this._needsHydration = true;
          this._showingCached = Boolean(this.leagues().length);
          this.error = '';
          this.render();
          this.scheduleRetry();
          return;
        }
      } else {
        this._registryEverReady = true;
      }
      this._registryPending = false;
      this._emptyResponses = 0;
      this._emptySince = 0;
      const leagues=this.preserveMissingFeeds(data.leagues);
      const retained=false;
      const diskRestored = leagues.some(l=>(l.cache_info?.restored_datasets||[]).length>0);
      // A league with only a news timestamp was previously considered fully
      // loaded: the initial screen stayed blank until the user left/reopened.
      // HA's `attempted` becomes true only AFTER the first ESPN refresh ends.
      // Keep asking the HA-local WebSocket while fixtures/tables are hydrating.
      const hasMatchOrTable = this.hasFootballContent(leagues);
      const incomplete = Boolean(data.bootstrap_partial) ||
        Boolean(data.recovery_status?.store_pending || data.recovery_status?.recovery_pending) ||
        !leagues.length || !hasMatchOrTable || leagues.some(l=>!l.ready);
      // A healthy disk-only snapshot IS valid first-view data. Do not keep
      // the loading state active simply because ESPN's 120-second grace
      // period has not ended or the coordinator has not yet started.
      this._needsHydration = incomplete;
      this.data = {...DEFAULT_DATA, ...alive(data),leagues};
      this.applyServerUI(data.ui_state);
      // A saved 'all' selection must not merge favourite clubs when My Clubs
      // is restored on reload. The league is chosen locally, not saved during bootstrap.
      if (this.tab==='clubs' && this.selectedLeague==='all' && leagues.length)
        this.selectedLeague=this.clubsLeagueDefault();
      this.locale = FN_WORDS[this.data.language] ? this.data.language : 'vi';
      if (this.selectedLeague !== 'all' && this.leagues().length && !this.leagues().some(l=>l.league_code===this.selectedLeague)) {
        // Server may be restoring entries and saved account preferences in a
        // different order. Correct the current view locally; NEVER write back
        // while bootstrapping, as this triggered a spurious 'Cannot save' error
        // and could replace the user's good preference with 'all'.
        console.debug('[Football News] Saved selection not currently available; using all competitions for display');
        this.selectedLeague='all';
      }
      this._last = Date.now();
      this._showingCached = diskRestored || leagues.some(l=>(l.errors||[]).length>0) || (incomplete && Boolean(this._snapshotAt));
      if(!retained && !incomplete) {
        this._snapshotAt = this._last;
        this._retryCount = 0;
        if (this._retryTimer) {clearTimeout(this._retryTimer);this._retryTimer=null;}
      }
      // Do not re-date old disk snapshots as if they were just fetched live.
      const sourceTimes = leagues.flatMap(l=>Object.values(l.updated_at||{}).map(ts)).filter(x=>x>0);
      const actualSourceTime = sourceTimes.length ? Math.max(...sourceTimes) : Date.now();
      this._snapshotAt = actualSourceTime; // Report HA/ESPN timestamps, not browser state.
      this.error = '';
      this.render();
      if (retained || incomplete) this.scheduleRetry();
      // Lazy shared club crests for the current view. HA Store is the source of
      // truth and discovery does not block the initial page or HA startup.
      if (['overview','fixtures','live','table','clubs'].includes(this.tab))
        this.scheduleTeamLogoDiscovery(this.merged().fixtures);
      // Restore the saved fixtures tab from the same shared HA Store on a new
      // device, without requiring the user to leave and enter again.
      if(this.tab==='fixtures' && leagues.length &&
         this._monthPrefetchedKey!==`${this.selectedLeague}|${this.monthValue}`)
        void this.loadFixturesMonth({cachedOnly:true});
      // A restored Live view checks current matchdays independently of the
      // previously saved calendar, via the central HA backend only.
      if (this.tab==='live' && leagues.length) void this.loadLiveNow();
      // Restored tabs must load their on-demand data on fresh component creation.
      // Optional per-team/player requests must not hold the primary snapshot
      // mutex. They have their own loading states and may take 12 seconds.
      if (this.tab === 'clubs') {
        if (this.selectedLeague !== 'all' && !this.teamCache[this.selectedLeague]) void this.loadTeams();
        void this.loadFavouriteClubBriefs();
      }
      if (['leaders','table','overview'].includes(this.tab)) {
        const candidate = this.previewLeague()?.league_code;
        if (candidate && !this.leaderCache[candidate]) void this.loadLeaders(candidate);
        if (this.tab==='overview') {void this.loadOverviewCalendar(candidate);void this.loadFavouriteForm(candidate);}
      }
    } catch (error) {
      if (connectionEpoch !== this._connectionEpoch || !this.isConnected) return;
      this.error = String(error?.message || 'WebSocket không phản hồi').slice(0, 240);
      this.diagnostic('ws_failed', `trace=${trace} ms=${Date.now()-this._lastAttempt} error=${this.error}`);
      // Ping is a standard HA WebSocket command, independent of Football News.
      // It identifies an unresponsive HA connection vs an integration handler
      // that is slow or unregistered. Never block the retry on this probe.
      void this.request({type:'ping'}, 2500, true).then(() =>
        this.diagnostic('ha_ping_ok', `trace=${trace} connection_healthy`), err =>
        this.diagnostic('ha_ping_failed', `trace=${trace} error=${String(err?.message||err).slice(0,100)}`));
      console.warn('[Football News] HA snapshot diagnostic',
        {backend:this._serverVersion || 'no_response',status:this._serverStatus,
         hasServerResponse:this._receivedSnapshot});
      this._showingCached = this.leagues().length > 0;
      console.warn('Football News dashboard request failed', this.error);
      this.render();
      this.scheduleRetry();
    }
    finally {
      if (connectionEpoch !== this._connectionEpoch) return;
      this._loading = false;
      if (this._syncPending && !this._uiSavePending) {
        this._syncPending=false;
        if (this.isConnected) void this.load();
      }
    }
  }
  async loadLiveNow({force=false}={}) {
    if (!this.isConnected || !this._hass || this.tab!=='live' ||
        !this.leagues().length || this._liveBusy) return;
    if (!force && Date.now()-(this._liveCheckedAt||0)<25000) return;
    this._liveBusy=true;
    this._liveCheckedAt=Date.now();
    this._liveError='';
    const league=this.selectedLeague;
    this.diagnostic('live_day_start',`league=${league}`);
    this.render();
    try {
      const result=await this.request({type:'football_news/live_now',league},25000);
      if (!this.isConnected || this.tab!=='live' || this.selectedLeague!==league) return;
      this._liveError=(result?.errors||[]).join(' · ').slice(0,300);
      this.diagnostic('live_day_result',`league=${league} checked=${result.checked}/${result.total} errors=${result.errors?.length||0} sources=${(result.leagues||[]).map(x=>x.source||'?').join(',')}`);
      // Reload the shared, HA-persisted snapshot, not a browser-only cache.
      await this.load({force:true});
      this.scheduleTeamLogoDiscovery(this.merged().fixtures);
    } catch(error) {
      this._liveError=String(error?.message||error).slice(0,220);
      this.diagnostic('live_day_failed',`league=${league} reason=${this._liveError}`);
    } finally {
      this._liveBusy=false;
      if (this.isConnected && this.tab==='live') this.render();
    }
  }
  async loadLeaders(league = this.previewLeague()?.league_code) {
    if (Date.now() < this._espnReadyAt) return;
    const old=this.leaderCache[league];
    if (!league || (old && !old.error && (old.loading || !old.savedAt ||
        Date.now()-old.savedAt < LEADER_TTL_MS))) return;
    this.leaderCache[league] = {loading:true};
    this.render();
    try {
      const result=await this.request({type:'football_news/leaders',league});
      this.leaderCache[league] = {...result,savedAt:Date.now()};
      // Leader stats are saved centrally by the HA coordinator.
    } catch(error) {
      this.leaderCache[league] = {leaders:[],error:true,
        errorMessage:String(error?.message || 'ESPN player statistics unavailable').slice(0,180)};
    }
    this.render();
  }
  favouriteClubsForLeague(code) {
    return (this.prefs().clubs||[]).filter(club => club.league===code && club.id).slice(0,5);
  }
  favouriteFormKey(clubs) {
    return clubs.map(c=>String(c.id)).sort().join(',');
  }
  async loadFavouriteForm(league=this.previewLeague()?.league_code) {
    if (Date.now() < this._espnReadyAt) return;
    if (!league || this.tab!=='overview' || !this.isConnected || !this._hass) return;
    const clubs=this.favouriteClubsForLeague(league);
    if(!clubs.length) return;
    const key=this.favouriteFormKey(clubs);
    const old=this.favouriteFormCache[league];
    if (old?.key===key && (old.loading || Date.now()-old.checkedAt <
        (old.error?120000:1800000))) return;
    this.favouriteFormCache[league]={key,loading:true,fixtures:old?.key===key?old.fixtures:[],checkedAt:0};
    this.render();
    try {
      // The server uses its shared month cache, never one ESPN call per club
      // or per browser. Longer than snapshot timeout because older months are
      // fetched only on demand, in bounded batches.
      const result=await this.request({type:'football_news/favourite_form',league},45000);
      if (this.favouriteFormKey(this.favouriteClubsForLeague(league))!==key) return;
      if (result?.league!==league || !Array.isArray(result.fixtures))
        throw new Error('Invalid favourite form snapshot');
      this.favouriteFormCache[league]={key,fixtures:result.fixtures,complete:result.complete,
        partial:result.partial,loading:false,checkedAt:Date.now()};
    } catch(error) {
      console.debug('[Football News] Optional favourite form lookup unavailable',league,
        String(error?.message||error).slice(0,150));
      if (this.favouriteFormCache[league]?.key===key)
        this.favouriteFormCache[league]={key,fixtures:old?.key===key?old.fixtures:[],
          loading:false,error:true,checkedAt:Date.now()};
    }
    if (this.isConnected && this.tab==='overview') this.render();
  }
  async loadTeams() {
    if (Date.now() < this._espnReadyAt) return;
    if(this.selectedLeague==='all' || (this.teamCache[this.selectedLeague] &&
       !this.teamCache[this.selectedLeague].error))return;
    const league=this.selectedLeague;
    this.teamCache[league]={loading:true};this.render();
    try {this.teamCache[league]=await this.request({type:'football_news/teams',league});}
    catch(e) {this.teamCache[league]={error:String(e?.message||'unavailable'),teams:[]};}
    this.render();
  }
  // Team summaries are requested only while the user views favourite clubs.
  // At most two requests run concurrently; no extra HA startup I/O.
  async loadFavouriteClubBriefs() {
    if (Date.now() < this._espnReadyAt) return;
    const favourites = this.clubsForSelectedLeague().filter(c=>c.id && c.league);
    const queue = favourites.filter(c=>!this.clubCache[`${c.league}:${c.id}`] &&
      !this._clubBriefPending.has(`${c.league}:${c.id}`));
    const read = async club => {
      const key=`${club.league}:${club.id}`;
      this._clubBriefPending.add(key);
      try {
        const detail=await this.request({type:'football_news/club_brief',league:club.league,team_id:club.id});
        if(detail?.name)this.clubCache[key]=detail;
      } catch(error) {
        console.debug('Football News optional club metadata unavailable',club.league,String(error?.message||error).slice(0,100));
        this.clubCache[key]={unavailable:true};
      } finally {
        this._clubBriefPending.delete(key);
        if(this.isConnected && this.tab==='clubs')this.render();
      }
    };
    for(let i=0;i<queue.length;i+=2)await Promise.all(queue.slice(i,i+2).map(read));
  }
  async _click(event) {
    const dismissLive = event.target.closest?.('[data-live-dismiss]');
    if (dismissLive?.dataset?.liveDismiss !== undefined) {
      this.dismissLivePopup(dismissLive.dataset.liveDismiss);
      return;
    }
    const dismissToast = event.target.closest?.('[data-toast-dismiss]');
    if (dismissToast?.dataset?.toastDismiss !== undefined) {
      this.dismissToast(dismissToast.dataset.toastDismiss);
      return;
    }
    const chosenTeam = event.target.closest('[data-fixture-suggestion]');
    if (chosenTeam && chosenTeam.dataset?.fixtureSuggestion !== undefined) {
      this.fixtureSearch = chosenTeam.dataset.fixtureSuggestion || '';
      const rounds = this.fixtureRounds(this.merged().fixtures);
      const index = rounds.findIndex(round => round.fixtures.some(match =>
        [match.home?.name,match.away?.name,match.home?.short_name,match.away?.short_name]
          .some(name => name && this.foldName(name).includes(this.foldName(this.fixtureSearch)))));
      if (index >= 0) this.roundIndex = index;
      this.render();
      return;
    }
    const close = event.target.closest('[data-close]');
    if (close && (close === event.target || close.classList.contains('modal-close'))) {
      this.modal = null; this._matchWasLiveAt = 0; this.render(); return;
    }
    const element = event.target.closest('[data-menu],[data-open-clubs],[data-reload-leagues],[data-tab],[data-league],[data-club],[data-match-star],[data-detail],[data-club-detail],[data-refresh],[data-sound],[data-month-fetch],[data-month-more],[data-round-prev],[data-round-next],[data-quick-setup],[data-team-load],[data-restore-cache],[data-toggle-diagnostics],[data-copy-diagnostics]');
    if (!element) return;
    const data = element.dataset;
    if (data.menu !== undefined) {
      this.dispatchEvent(new Event('hass-toggle-menu', {bubbles:true, composed:true}));
      return;
    }
    if (data.openClubs !== undefined) {
      await this.chooseView('clubs'); return;
    }
    if (data.reloadLeagues !== undefined) {
      if (!this.data.admin || this.setupBusy) return;
      this.setupBusy = true; this.setupState = this.t('setupRunning'); this.render();
      try {
        const result = await this.request({type:'football_news/reload_entries'});
        this.setupState = result?.errors?.length ? result.errors.join(' · ') : this.t('reloadCompleted');
        await this.load();
      } catch(e) { this.setupState = String(e?.message || e).slice(0,200); }
      finally {this.setupBusy = false; this.render();}
      return;
    }
    if(data.quickSetup !== undefined) {
      if(this.setupBusy || !this.data.admin)return;
      this.setupBusy=true;this.setupState=this.t('setupRunning');this.render();
      try {
        const result=await this.request({type:'football_news/quick_setup'});
        this.setupState=result?.errors?.length ? `${this.t('setupCreated')} ${result.errors.join(' · ')}` : this.t('setupCreated');
        await this.load();
      } catch(e) {this.setupState=`${this.t('setupFailed')} (${String(e?.message||'unknown').slice(0,150)})`;}
      finally {this.setupBusy=false;this.render();}
      return;
    }
    if(data.teamLoad !== undefined) {await this.loadTeams();return;}
    if (data.tab) {
      if (data.previewLeague) await this.chooseLeague(data.previewLeague);
      await this.chooseView(data.tab); return;
    }
    if (data.league && !data.club && !data.matchStar && !data.clubDetail) {
      await this.chooseLeague(data.league);return;
    }
    if (data.sound !== undefined) {this.audioEnabled = !this.audioEnabled; this.render(); return;}
    if (data.roundPrev !== undefined || data.roundNext !== undefined) {this.roundIndex=(this.roundIndex??0)+(data.roundPrev!==undefined?-1:1);this.render();return;}
    if (data.monthMore !== undefined) {this.monthLimit=Math.min(800,this.monthLimit+30);this.render();return;}
    if (data.monthFetch !== undefined) {
      const input=this.shadowRoot.querySelector('[data-month-input]');
      const month=input?.value || this.monthValue;
      this.monthValue=month;
      this.monthLimit=30;
      await this.loadFixturesMonth();return;
    }
    if (data.toggleDiagnostics !== undefined) {
      this._diagOpen = !this._diagOpen; this.render(); return;
    }
    if (data.copyDiagnostics !== undefined) {
      const report = this.diagnosticText();
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
          await navigator.clipboard.writeText(report);
        } else {
          // Clipboard API is often unavailable on Home Assistant HTTP LAN URLs.
          const field=document.createElement('textarea');
          field.value=report;
          field.setAttribute('readonly','');
          field.style.cssText='position:fixed;left:-9999px;top:0';
          document.body.appendChild(field);
          field.select();
          let copied=false;
          try {copied=Boolean(document.execCommand?.('copy'));}
          finally {field.remove();}
          if (!copied) throw Error('Trình duyệt không hỗ trợ sao chép tự động; hãy giữ và chọn văn bản log.');
        }
        this.diagnostic('log_copied', `lines=${this._diagEvents.length}`);
      } catch (error) {
        this.diagnostic('log_copy_failed', String(error?.message||error).slice(0,80));
      }
      this.render(); return;
    }
    if (data.restoreCache !== undefined) {
      // Unlike a regular refresh, this always starts a new HA Store request.
      // Before this fix, load() silently returned while _loading was true,
      // making the button appear broken on the first Companion page visit.
      if (Date.now()-this._lastManualRetry<800) return;
      this._lastManualRetry=Date.now();
      this.diagnostic('manual_storage_retry', `previous_trace=${this._lastTrace||'none'}`);
      this._registryPending=true;
      this._needsHydration=true;
      this.error='';
      this.render(); // Show a visible retry immediately, even if the old WS is hung.
      await this.load({force:true});
      return;
    }
    if (data.refresh !== undefined) {
      // Revalidate overview months after a user-triggered refresh. The server
      // Store remains the only persisted source; preserve visible cached rows.
      if (this.tab==='overview') {
        for(const entry of Object.values(this.overviewMonthCache)) entry.checkedAt=0;
      }
      // If a reload still has no league registry, do not issue an ESPN service
      // call that is guaranteed to fail; first read the local HA cache.
      if (!this.leagues().length) { await this.load();return; }
      if (this.tab==='live') { await this.loadLiveNow({force:true});return; }
      try {
        await this._hass?.callService('football_news','refresh',{});
        this.error='';
        this.leaderCache = {}; // refresh on-demand leader feeds on the next load
      } catch (err) {
        this.error=`${this.t('error')}: ${String(err?.message||err).slice(0,180)}`;
        console.warn('Football News refresh error',err?.message);
        this.render();return;
      }
      await this.load();return;
    }
    if (data.club || data.matchStar !== undefined) {
      if (!this.data.admin || this.savingFavourite) return;
      this.savingFavourite=true;
      this.saveStatus=null;
      for (const signature of this._toastSeen) if (signature.startsWith('save|')) this._toastSeen.delete(signature);
      for (const signature of this._toastActive.keys()) if (signature.startsWith('save|')) this._toastActive.delete(signature);
      try {
        if (data.club) {
          const current=(this.prefs().clubs||[]).some(c=>c.id===data.club && c.league===data.teamLeague);
          const reply=await this.request({type:'football_news/set_favourite',league:data.teamLeague,
            team_id:data.club,name:data.name||'',enabled:!current});
          if (reply?.saved !== true || !Array.isArray(reply.clubs)) throw new Error('Server did not confirm saving');
          // Prefer the acknowledged server copy; never fake a successful save.
          this.data.preferences={...this.prefs(),clubs:reply.clubs};
          if(this.tab==='overview') {void this.loadOverviewCalendar();void this.loadFavouriteForm();}
          this.saveStatus={ok:true,message:current?this.t('favouriteRemoved'):this.t('favouriteSaved')};
          if(this.tab==='clubs')void this.loadFavouriteClubBriefs();
        } else {
          const reply=await this.request({type:'football_news/toggle_favourite',kind:'match',
            league:data.fixtureLeague,event_id:data.matchStar});
          if(!reply || !Array.isArray(reply.matches))throw new Error('Server did not confirm saving');
          this.data.preferences=reply;
          this.saveStatus={ok:true,message:this.t('favouriteSaved')};
        }
      } catch(err) {
        this.saveStatus={ok:false,message:`${this.t('favouriteError')}: ${String(err?.message||err).slice(0,180)}`};
        console.error('Football News favourite save failed',err);
      } finally {this.savingFavourite=false;this.render();}
      return;
    }
    if (data.clubDetail) {
      const league = data.teamLeague, team_id=data.clubDetail;
      this.modal={type:'club',loading:true,league,team_id};this.render();
      try {
        const result=await this.request({type:'football_news/club',league,team_id});
        if(this.modal?.team_id === team_id) this.modal={type:'club',...alive(result)};
      } catch {if(this.modal?.team_id === team_id) this.modal={type:'club',error:true};}
      this.render();return;
    }
    if (data.detail) {
      const id=data.detail, league=data.fixtureLeague;
      this._matchWasLiveAt = 0;
      const opening=this.merged().fixtures.find(f=>f.id===id && f.league===league);
      if (opening?.state==='in') this._matchWasLiveAt=Date.now();
      this.modal={type:'match',loading:true,id,league};this.render();
      try {
        const result=await this.request({type:'football_news/match',event_id:id,league});
        if(this.modal?.id === id) this.modal={type:'match',id,league,...alive(result)};
      } catch {if(this.modal?.id === id) this.modal={type:'match',id,error:true};}
      this.render();
      if(this.modal?.type==='match' && this.modal.id===id && !this.modal.loading && !this.modal.error)
        void this.loadMatchSquads(id,league);
    }
  }
  previewFixture(match) {
    match=this.enrichFixture(match);
    const side=(team)=>`<div class="preview-team">${team?.logo?`<img loading="lazy" src="${esc(team.logo)}" alt="">`:'<span class="preview-crest-placeholder" aria-hidden="true">⚽</span>'}<span>${esc(team?.name||team?.short_name||'–')}</span></div>`;
    const middle=match.state==='pre'?`<span class="preview-vs">VS</span>`:
      `<span class="preview-score">${esc(match.home?.score??'–')} : ${esc(match.away?.score??'–')}</span>`;
    return `<div class="preview-fixture">${side(match.home)}<div class="preview-center">${middle}<span class="preview-date">${esc(this.date(match.kickoff))}</span></div>${side(match.away)}</div>`;
  }
  previewTable(rows) {
    const league=this.previewLeague()?.league_code;
    return `<table class="preview-mini-table"><tbody>${rows.slice(0,4).map((raw,i)=>{const r=this.resolveFixtureTeam(league,raw);return `<tr><td>${esc(r.position??i+1)}</td><td><div class="preview-club">${r.logo?`<img loading="lazy" src="${esc(r.logo)}" alt="">`:'<span class="fn-badge-image-fallback" aria-hidden="true">⚽</span>'}<span>${esc(r.name)}</span></div></td><td>${esc(r.points??'–')}</td></tr>`;}).join('')}</tbody></table>`;
  }
  previewGames(items) {
    // Six upcoming matches. Each poster mirrors the featured fixture: the
    // club crest sits ABOVE its name, with VS + kickoff in the centre.
    const fixtures=items.slice(0,6);
    const team=(club,position)=>`<div class="preview-match-club preview-match-club--${position}">${club?.logo?`<img loading="lazy" decoding="async" src="${esc(club.logo)}" alt="">`:'<span class="preview-mini-crest-fallback" aria-hidden="true">⚽</span>'}<span class="preview-mini-club-name">${esc(club?.name||club?.short_name||'–')}</span></div>`;
    return `<div class="overview-fixtures-list">${fixtures.map(raw=>{const f=this.enrichFixture(raw);return `<div class="preview-mini-game"><div class="preview-mini-matchup">${team(f.home,'home')}<div class="preview-mini-center"><span class="preview-vs">vs</span><small class="preview-mini-kickoff">${esc(this.date(f.kickoff))}</small></div>${team(f.away,'away')}</div></div>`;}).join('')}</div>`;
  }
  favouriteFixtures(league, fixtures) {
    // One accurate game per unique event; the historical feed is optional and
    // never replaces the newest coordinator scores.
    const clubs=this.favouriteClubsForLeague(league);
    const cache=this.favouriteFormCache[league];
    const key=this.favouriteFormKey(clubs);
    const historical=cache?.key===key ? (cache.fixtures||[]) : [];
    const byId=new Map();
    for (const fixture of historical) if (fixture?.id) byId.set(String(fixture.id),fixture);
    for (const fixture of fixtures) if (fixture?.id) byId.set(String(fixture.id),fixture);
    return [...byId.values()];
  }
  clubOverviewLogo(league, club, games) {
    const id=String(club.id);
    const row=(this.data.leagues||[]).find(l=>l.league_code===league)?.standings
      ?.find(team=>String(team.id)===id);
    if(row?.logo && fnESPNTeamLogo(row.logo))return row.logo;
    const fromStore=fnESPNTeamLogo(this.logoCache?.[league]?.logos?.[fnTeamNameKey(club.name)]||'');
    if(fromStore)return fromStore;
    const match=games.find(f=>String(f.home?.id)===id || String(f.away?.id)===id);
    const candidate=String(match?.home?.id)===id?match?.home?.logo:match?.away?.logo;
    return fnESPNTeamLogo(candidate||'');
  }
  previewFavouriteNext(fixtures,clubs,league) {
    // Show one full-crest matchup per distinct upcoming match. When two
    // favourites meet each other, one card represents BOTH clubs; never show
    // the same fixture twice. The remaining clubs keep their own next match.
    const now=Date.now();
    const future=fixtures.filter(f=>f.state==='pre' && ts(f.kickoff)>=now-300000)
      .sort((a,b)=>ts(a.kickoff)-ts(b.kickoff));
    const seen=new Set();
    const selected=[];
    const missing=[];
    for(const club of clubs) {
      const id=String(club.id);
      const next=future.find(f=>this.clubIsTeam(club,f.home) || this.clubIsTeam(club,f.away));
      if (!next) {missing.push(club.name||this.t('team'));continue;}
      const identity=String(next.id||`${next.kickoff}|${next.home?.id}|${next.away?.id}`);
      if(seen.has(identity))continue;
      seen.add(identity);
      // If the scoreboard does not include a crest, use the league table,
      // never a badge from another competition.
      const standing=(this.data.leagues||[]).find(l=>l.league_code===league)?.standings||[];
      const logoFor=team=>this.resolveFixtureTeam(league,team)?.logo || standing.find(row=>String(row.id)===String(team?.id))?.logo || '';
      const complete={...next,home:{...next.home,logo:logoFor(next.home)},
        away:{...next.away,logo:logoFor(next.away)}};
      selected.push(complete);
    }
    selected.sort((a,b)=>ts(a.kickoff)-ts(b.kickoff));
    const cards=selected.map(match=>['fpl_mirror','open_matchday'].includes(match.source) ?
      `<div class="favourite-next-fixture" title="${esc(this.locale==='vi'?'Lịch dự phòng, chưa có chi tiết trận đấu':'Fallback schedule, no match details')}">${this.previewFixture(match)}</div>` :
      `<button type="button" class="favourite-next-fixture"
      data-detail="${esc(match.id)}" data-fixture-league="${esc(league)}"
      aria-label="${esc(`${match.home?.name||'–'} - ${match.away?.name||'–'}, ${this.date(match.kickoff)}`)}"
      title="${esc(this.t('details'))}">${this.previewFixture(match)}</button>`).join('');
    const cachedMonths=Object.entries(this.overviewMonthCache)
      .filter(([key])=>key.startsWith(`${league}|`));
    const pending=Boolean(this.isConnected && this._hass &&
      (cachedMonths.length<2 || cachedMonths.some(([,entry])=>entry?.loading || entry?.deferred)));
    return `<div class="favourite-next-list favourite-next-posters">${cards}${missing.length?
      `<p class="favourite-next-missing">${esc(pending?
        (this.locale==='vi'?'Đang kiểm tra lịch HA Store cho: ':'Checking saved fixtures for: '):
        (this.locale==='vi'?'Chưa có lịch trận tiếp theo: ':'No upcoming fixture: '))}${esc(missing.join(', '))}</p>`:''}</div>`;
  }
  previewFavouriteForms(fixtures,clubs,league) {
    const all=this.favouriteFixtures(league,fixtures);
    const state=this.favouriteFormCache[league];
    const waiting=state?.key===this.favouriteFormKey(clubs) && state.loading;
    const failed=state?.key===this.favouriteFormKey(clubs) && state.error;
    return `<div class="favourite-form-list">${clubs.map(club=>{
      const id=String(club.id);
      const recent=all.filter(f=>f.state==='post' &&
        (this.clubIsTeam(club,f.home) || this.clubIsTeam(club,f.away)) &&
        Number.isInteger(f.home?.score)&&Number.isInteger(f.away?.score))
        .sort((a,b)=>ts(b.kickoff)-ts(a.kickoff)).slice(0,10).reverse();
      const logo=this.clubOverviewLogo(league,club,all);
      const badge=logo?`<img src="${esc(logo)}" alt="" loading="lazy">`:'<span class="fav-crest-placeholder">⚽</span>';
      const tokens=recent.map(f=>{
        const home=this.clubIsTeam(club,f.home);
        const scored=home?f.home.score:f.away.score;
        const conceded=home?f.away.score:f.home.score;
        const result=scored>conceded?'W':scored===conceded?'D':'L';
        const opponent=home?f.away?.name:f.home?.name;
        const title=`${this.date(f.kickoff)} · ${opponent||'–'} · ${scored}:${conceded}`;
        return `<span class="form-token ${result}" title="${esc(title)}" aria-label="${esc(title)}: ${esc(this.t(result==='W'?'formWin':result==='D'?'formDraw':'formLoss'))}">${result}</span>`;
      }).join('');
      const note=recent.length<10 ? (waiting?
        (this.locale==='vi'?' · Đang lấy thêm lịch sử…':' · Loading match history…'):
        failed?(this.locale==='vi'?' · ESPN chưa phản hồi':' · ESPN unavailable'):
        (this.locale==='vi'?' · Chỉ hiển thị trận đã có dữ liệu':' · Available completed games only')):'';
      return `<div class="favourite-form-item"><div class="favourite-form-head">${badge}
        <strong>${esc(club.name||this.t('team'))}</strong>
        <small>${recent.length}/10 ${esc(this.t('matches'))}${esc(note)}</small></div>
        ${recent.length?`<div class="form-row">${tokens}</div>`:
         `<p class="favourite-form-empty">${esc(waiting?(this.locale==='vi'?'Đang tải 10 trận gần nhất…':'Loading recent matches…'):
           (this.locale==='vi'?'Chưa có trận kết thúc được ESPN xác nhận':'No confirmed final results from ESPN'))}</p>`}
      </div>`;
    }).join('')}</div>`;
  }
  scorerRows(league, category='goals', count=5) {
    return (this.leaderCache[league]?.leaders||[]).filter(p=>p.category===category &&
      Number.isFinite(Number(p.value))).slice(0,count);
  }
  // Exact ESPN team ID is preferred. Name matching is restricted to one
  // competition and must be unambiguous; never substitute a badge from another league.
  teamLogoLookup(leagueCode) {
    const current=(this.data.leagues||[]).find(l=>l.league_code===leagueCode)||{};
    const loaded=(this.teamCache?.[leagueCode]?.teams||[]);
    const entries=[];
    const add=(team)=>{
      if (!team || typeof team !== 'object') return;
      const logo=fnESPNTeamLogo(team.logo||team.team_logo||'');
      if (!logo) return;
      const id=String(team.id||team.team_id||'').trim();
      for(const candidate of [team.name,team.displayName,team.short_name,team.shortName]) {
        const key=fnTeamNameKey(candidate);
        if(key)entries.push({id,key,logo});
      }
      if(!team.name && id)entries.push({id,key:'',logo});
    };
    for(const team of (current.standings||[]))add(team);
    for(const match of (current.fixtures||[])) {add(match.home);add(match.away);}
    for(const team of loaded)add(team);
    for(const match of (this.monthData?.fixtures||[])) {
      if(match.league===leagueCode){add(match.home);add(match.away);}
    }
    for(const [key,url] of Object.entries(this.logoCache?.[leagueCode]?.logos||{})) {
      const logo=fnESPNTeamLogo(url);
      if(logo)entries.push({id:'',key,logo});
    }
    return (player)=>{
      const direct=fnESPNTeamLogo(player.team_logo||'');
      if(direct)return direct;
      const id=String(player.team_id||'').trim();
      const byId=id?entries.filter(entry=>entry.id===id):[];
      if(byId.length && new Set(byId.map(entry=>entry.logo)).size===1)return byId[0].logo;
      const key=fnTeamNameKey(player.team);
      if(!key)return '';
      const matches=entries.filter(entry=>entry.key===key);
      return matches.length && new Set(matches.map(entry=>entry.logo)).size===1?matches[0].logo:'';
    };
  }
  playerClubBadge(player,index=0,lookup=null) {
    const tone=index===0?'gold':index===1?'silver':index===2?'bronze':'standard';
    const logo=typeof lookup==='function'?lookup(player):fnESPNTeamLogo(player.team_logo||'');
    const label=logo?`Logo ${player.team||'câu lạc bộ'}`:'Chưa có logo câu lạc bộ từ ESPN';
    return `<span class="club-leader-logo ${tone} ${logo?'':'is-missing-logo'}" role="img" aria-label="${esc(label)}">
      ${logo?`<img src="${esc(logo)}" alt="" loading="lazy" decoding="async">`:''}
      <span class="club-logo-fallback">${FN_NEUTRAL_CLUB_SVG}</span></span>`;
  }
  previewScorer(player,label,index=0,lookup=null) {
    return `${this.playerClubBadge(player,index,lookup)}<span class="player-info"><strong>${esc(player.player)}</strong><small>${esc(player.team||'')}</small></span><span class="value" aria-label="${esc(player.value)} ${esc(label)}">${esc(player.value)}</span>`;
  }
  // One source of truth for both the 3-row Overview podium and the full
  // player leaderboards. Keeping the markup identical prevents spacing drift.
  leaderRowMarkup(player,index,label,lookup,compact=false) {
    const podium=index<3?'podium-'+['first','second','third'][index]:'';
    const classes=compact?'scorer-rank leader-entry overview-leader-entry':'leader-entry';
    const rank=compact?`<span class="scorer-place">${index+1}</span>`:`<span class="leader-rank">${index+1}</span>`;
    return `<div class="${classes} ${podium}">${rank}${this.previewScorer(player,label,index,lookup)}</div>`;
  }
  overviewCards(combined) {
    const active=this.previewLeague();
    if(!active)return '';
    const league=active.league_code;
    const games=this.overviewCalendarGames(active);
    const future=games.filter(f=>f.state==='pre').sort((a,b)=>ts(a.kickoff)-ts(b.kickoff));
    const completed=games.filter(f=>f.state==='post').sort((a,b)=>ts(b.kickoff)-ts(a.kickoff));
    const sections=[];
    const add=(title,body,view,klass='')=>{if(body)sections.push(this.card(title,body,view,league,klass));};
    const favouriteClubs=this.favouriteClubsForLeague(league);
    add('🗓 '+this.t('nextFixture'),favouriteClubs.length?
      this.previewFavouriteNext(future,favouriteClubs,league):
      (future[0]?this.previewFixture(future[0]):''),'fixtures','overview-match-card');
    add('🏆 '+this.t('topFour'),active.standings?.length?this.previewTable(active.standings):'','table');
    add('🏁 '+this.t('latestResult'),completed[0]?this.previewFixture(completed[0]):'','results','overview-match-card');
    add('📈 '+this.t('recentForm'),favouriteClubs.length?
      this.previewFavouriteForms(games,favouriteClubs,league):'','clubs');
    const scorers=this.scorerRows(league);
    const lookup=this.teamLogoLookup(league);
    const previewLeaderRows=(players,label)=>players.length?`<div class="scorer-podium">${players.slice(0,3).map((p,i)=>this.leaderRowMarkup(p,i,label,lookup,true)).join('')}</div>`:'';
    add('⚽ '+this.t('topScorer'),previewLeaderRows(scorers,this.t('goalsLabel')),'leaders');
    add('🎯 '+this.t('topAssists'),previewLeaderRows(this.scorerRows(league,'assists'),this.t('playerAssists')),'leaders');
    add('📆 '+this.t('nextThree'),future.length?this.previewGames(future):'','fixtures','overview-fixtures-card');
    return sections.length?`<div class="overview-previews">${sections.join('')}</div>`:'';
  }
  leaderTables(league) {
    const lookup=this.teamLogoLookup(league);
    const groups=[['goals',this.t('topScorer')],['assists',this.t('topAssists')],['yellow_cards',this.t('topYellowCards')],['red_cards',this.t('topRedCards')],['rating',this.t('topRatings')],['appearances',this.t('topAppearances')],['minutes',this.t('topMinutes')]];
    const sections=groups.map(([category,title])=>{
      // Full Players view: up to 15 scorers + 15 assist leaders; Overview remains Top 3.
      const rows=this.scorerRows(league,category,['goals','assists'].includes(category)?15:3);
      if(!rows.length)return '';
      return `<section class="leader-section" aria-label="${esc(title)}"><h4>${esc(title)}</h4>${rows.map((player,index)=>this.leaderRowMarkup(player,index,title,lookup)).join('')}</section>`;
    }).filter(Boolean);
    // An intrinsic grid uses two equal columns only where the Home Assistant panel
    // is actually wide enough (including when the HA sidebar occupies some space).
    return sections.length?`<div class="leaders-grid">${sections.join('')}</div>`:'';
  }
  themeForLeague() {
    const code = this.selectedLeague === 'all' ? this.previewLeague()?.league_code : this.selectedLeague;
    return this.visualStyle === 'auto' ? (FN_LEAGUE_STYLES[code] || 'premier') : this.visualStyle;
  }
  railNav() {
    return VIEW_KEYS.map(key => `<button type="button" data-tab="${key}" class="${this.tab===key?'active':''}"
      title="${esc(this.t(key))}" aria-label="${esc(this.t(key))}" aria-current="${this.tab===key?'page':'false'}">
      <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">${FN_V24_NAV_PATHS[key]}</svg></button>`).join('');
  }
  themeSwitcher() {
    const options=FN_STYLE_IDS.map(id=>`<option value="${id}" ${this.visualStyle===id?'selected':''}>${FN_COMPACT_STYLE_LABELS[id]}</option>`).join('');
    const label=this.locale==='vi'?'Chọn giao diện':'Choose appearance';
    return `<select class="style-select toolbar-theme-select" data-style-select aria-label="${label}" title="${label}">${options}</select>`;
  }
  leagueMasthead(selectOptions='',leagueOptions='') {
    const league=this.previewLeague();
    const code=league?.league_code || (this.selectedLeague==='all'?'':this.selectedLeague);
    const brand=FN_LEAGUE_BRANDS[code] || {motto:'FOOTBALL • MATCH CENTRE'};
    const leagueName=league?.name || 'Football News';
    const officialLogo=fnLeagueLogo(code, league?.logo);
    return `<section class="league-masthead" aria-label="${esc(leagueName)}">
      <div class="league-brand-identity">
        <div class="league-mark ${officialLogo?'':'is-missing-logo'} ${officialLogo.includes('/500-dark/')?'is-light-art':''}" data-league-code="${esc(code)}" aria-label="${esc(leagueName)}">
          ${officialLogo?`<img loading="eager" decoding="async" fetchpriority="high" width="96" height="96" src="${esc(officialLogo)}" alt="Logo ${esc(leagueName)}">`:''}
          <div class="league-fallback" role="img" aria-label="Logo ESPN chưa khả dụng">${FN_NEUTRAL_LEAGUE_SVG}</div></div>
        <div class="league-brand-copy"><span class="league-eyebrow">${esc(brand.motto)}</span>
          <h2>${esc(leagueName)}</h2><span class="league-subtitle">FOOTBALL NEWS · ESPN</span></div>
      </div>
      <div class="stadium-hero-bottom">
        <div class="view-controls">
          <div class="select-group"><select id="fn-view" class="fn-select" data-view-select aria-label="${this.t('viewLabel')}">${selectOptions}</select></div>
          <div class="select-group"><select id="fn-league" class="fn-select" data-league-select aria-label="${this.t('leagueLabel')}">${leagueOptions}</select></div>
        </div>
      </div>
    </section>`;
  }
  status(f) {return (this._showingCached && f.state === 'in') || (['fpl_mirror','open_matchday'].includes(f.source) && f.state==='pre' && ts(f.kickoff)<Date.now()) ? (this.locale==='vi'?'Chưa xác minh':'Not verified') : f.state === 'in' ? this.t('live') : f.state === 'post' ? this.t('final') : this.t('pregame');}
  clubStar(match, team) {
    if (!this.data.admin || !team.id) return '';
    const saved=(this.prefs().clubs||[]).find(c=>c.league===match.league && this.clubIsTeam(c,team));
    const native=this.data.leagues?.find(l=>l.league_code===match.league)?.standings
      ?.find(t=>this.clubIsTeam(t,team));
    // FPL's synthetic club IDs must never be saved as ESPN favourites.
    const id=/^(?:fpl-|omd-|live2sport-)/.test(String(team.id||''))?(saved?.id||native?.id):team.id;
    if(!id)return '';
    return `<button class="fav ${saved?'on':''}" data-club="${esc(id)}" data-name="${esc(team.name)}" data-team-league="${esc(match.league)}" title="${this.t('favourites')}">${saved?'★':'☆'}</button>`;
  }
  matches(items) {
    if (!items.length) return `<div class="empty">${esc(this.t(this.tab==='live'?'noLive':'none'))}</div>`;
    const watched = this.prefs().matches || [];
    return `<div class="tiles">${items.map(item => {
      const f=this.enrichFixture(item);
      const home=alive(f.home),away=alive(f.away);
      const score=f.state==='pre' ? '–' : `${home.score??'–'} : ${away.score??'–'}`;
      const flagged=watched.includes(`${f.league}:${f.id}`);
      return `<article class="match" data-fixture-card="${esc(`${home.name||''} ${away.name||''} ${home.short_name||''} ${away.short_name||''}`)}"><div class="matchhead"><span>${esc(f.league_name||f.league)} · ${esc(this.date(f.kickoff))}</span><div class="mini"><span class="mark ${esc(f.state)}">${esc(this.status(f))}</span>${this.data.admin && !['fpl_mirror','open_matchday','live2sport'].includes(f.source)?`<button class="fav ${flagged?'on':''}" data-match-star="${esc(f.id)}" data-fixture-league="${esc(f.league)}" title="${esc(this.t('notifications'))}">${flagged?'🔔':'♧'}</button>`:''}</div></div>
      <div class="teams"><div class="side side-home"><div class="team-identity">${home.logo?`<img loading="lazy" alt="" src="${esc(home.logo)}">`:`<span class="fn-badge-image-fallback" aria-hidden="true">⚽</span>`}<span title="${esc(home.name||'')}">${esc(home.short_name||home.name||'—')}</span></div>${this.clubStar(f,home)}</div>
      <div class="score">${esc(score)}</div><div class="side side-away"><div class="team-identity">${away.logo?`<img loading="lazy" alt="" src="${esc(away.logo)}">`:`<span class="fn-badge-image-fallback" aria-hidden="true">⚽</span>`}<span title="${esc(away.name||'')}">${esc(away.short_name||away.name||'—')}</span></div>${this.clubStar(f,away)}</div></div>
      <div class="matchfoot"><span>${esc(f.venue||this.t('unknown'))}</span><span>${esc(f.status||'')}</span>${['fpl_mirror','open_matchday','live2sport'].includes(f.source)?`<span class="muted" title="${esc(this.locale==='vi'?'Lịch dự phòng, không có chi tiết ESPN':'Independent calendar, ESPN details unavailable')}">${esc(f.source==='live2sport'?'Live2Sport · tỷ số độc lập':this.locale==='vi'?'Lịch dự phòng':'Fallback calendar')}</span>`:`<button class="detail-btn" data-detail="${esc(f.id)}" data-fixture-league="${esc(f.league)}">${this.t('details')}</button>`}</div></article>`;
    }).join('')}</div>`;
  }
  card(title, body, view, league='', cardClass='') {
    return `<section class="block ${esc(cardClass)}"><div class="blockhead"><h3>${esc(title)}</h3>${view?`<button data-tab="${view}" ${league?`data-preview-league="${esc(league)}"`:''}>${this.t('view')} →</button>`:''}</div>${body}</section>`;
  }
  standings(rows) {
    if (!rows.length) return `<div class="empty">${this.selectedLeague==='all'?this.t('selectLeague'):this.t('noTable')}</div>`;
    const hasZones = rows.some(row=>['champion','champions','relegation','playoff'].includes(row.zone));
    const legend = hasZones ? `<div class="standing-legend" aria-label="Chú giải màu bảng xếp hạng">
      <span><i class="zone-dot champion"></i> Đầu bảng</span>
      <span><i class="zone-dot champions"></i> Vị trí C1 cơ bản</span>
      <span><i class="zone-dot playoff"></i> Play-off trụ hạng</span>
      <span><i class="zone-dot relegation"></i> Nhóm xuống hạng</span>
    </div><p class="standings-disclaimer">Màu chỉ thể hiện vị trí tạm thời, không phải suất đã chắc chắn. Suất C1 cộng thêm của UEFA có thể thay đổi theo mùa; suất qua cúp và quyết định kỷ luật không được suy đoán.</p>` : '';
    const league=this.previewLeague()?.league_code;
    return `<div class="tablewrap"><table><thead><tr>${['rank','team','played','wins','draws','losses','gf','ga','diff','pts'].map(k=>`<th>${this.t(k)}</th>`).join('')}</tr></thead><tbody>${rows.map((raw,i)=>{const r=this.resolveFixtureTeam(league,raw);return `<tr class="standing-zone ${esc(r.zone||'')}" title="${esc(r.note||'Vị trí tạm thời')}"><td>${esc(r.position??i+1)}</td><td><div class="standing">${r.logo?`<img loading="lazy" src="${esc(r.logo)}" alt="">`:''}${this.data.admin && r.id?`<button class="fav ${this.prefs().clubs?.some(c=>c.id===r.id&&c.league===(this.selectedLeague==='all'?this.previewLeague()?.league_code:this.selectedLeague))?'on':''}" data-club="${esc(r.id)}" data-name="${esc(r.name)}" data-team-league="${esc(this.selectedLeague==='all'?this.previewLeague()?.league_code:this.selectedLeague)}">☆</button>`:''}<span>${esc(r.name)}</span></div></td>${['played','wins','draws','losses','goals_for','goals_against','difference','points'].map(k=>`<td>${esc(r[k]??'–')}</td>`).join('')}</tr>`;}).join('')}</tbody></table></div>${legend}`;
  }
  news(items) {
    return items.length?items.map(n=>`<a class="news-card" target="_blank" rel="noopener noreferrer" href="${esc(n.url)}"><strong>${esc(n.title)}</strong><span class="snippet">${esc(n.description||'')}</span><small>📰 ${esc(n.league)} · ${esc(n.published?this.date(n.published):'')} · ${this.t('read')} ↗</small></a>`).join(''):`<div class="empty">${this.t('noNews')}</div>`;
  }
  clubs(fixtures,standings) {
    const clubs=this.clubsForSelectedLeague();
    if(!clubs.length)return `<div class="empty">${this.t('noClubs')}</div>`;
    const byLeague=new Map(this.leagues().map(l=>[l.league_code,l]));
    return `<div class="club-cards">${clubs.map(c=>{
      const league=byLeague.get(c.league);
      const table=(league?.standings||[]).find(r=>String(r.id)===String(c.id));
      const directory=(this.teamCache[c.league]?.teams||[]).find(t=>String(t.id)===String(c.id));
      const detail=this.clubCache[`${c.league}:${c.id}`]||{};
      const clubName=detail.name||directory?.name||table?.name||c.name||this.t('team');
      const logo=fnESPNTeamLogo(this.logoCache?.[c.league]?.logos?.[fnTeamNameKey(clubName)]||'')||
        detail.logo||directory?.logo||table?.logo||'';
      const ground=detail.stadium||directory?.stadium||'';
      const founded=detail.founded_year||directory?.founded_year||'';
      return `<article class="club-profile-card">
        <div class="club-profile-main">
          <div class="club-badge">${logo?`<img loading="lazy" src="${esc(logo)}" alt="${esc(clubName)}">`:'⚽'}</div>
          <div class="club-profile-intro"><span class="club-competition">⭐ ${esc(league?.name||c.league)}</span>
            <h3 title="${esc(clubName)}">${esc(clubName)}</h3>
            <div class="club-meta">
              ${ground?`<span>🏟 ${esc(ground)}</span>`:''}
              ${founded?`<span>📅 ${this.t('foundedYear')}: ${esc(founded)}</span>`:''}
              ${table?.position?`<span>🏆 #${esc(table.position)} · ${esc(table.points??'–')} ${this.t('pts')}</span>`:''}
            </div>
          </div>
        </div>
        <div class="club-profile-actions">
          <button class="club-detail-button" data-club-detail="${esc(c.id)}" data-team-league="${esc(c.league)}">${this.t('detailsClub')} →</button>
          ${this.data.admin?`<button class="club-remove" data-club="${esc(c.id)}" data-name="${esc(c.name)}" data-team-league="${esc(c.league)}" aria-label="${this.t('unpin')}: ${esc(clubName)}" title="${this.t('unpin')}">☆</button>`:''}
        </div>
      </article>`;
    }).join('')}</div>`;
  }
  teamDirectory() {
    if(this.selectedLeague==='all')return `<div class="empty">${this.t('chooseLeagueFirst')}</div>`;
    const cached=this.teamCache[this.selectedLeague];
    if(!cached)return `<div class="team-controls"><button class="refresh" data-team-load>${this.t('loadTeams')}</button></div>`;
    if(cached.loading)return `<div class="empty">${this.t('waiting')}</div>`;
    if(cached.error)return `<div class="warn">${this.t('teamError')} ${esc(cached.error)}</div><button class="refresh" data-team-load>${this.t('refresh')}</button>`;
    const fav=this.clubsForSelectedLeague();
    return `<p class="muted">${this.t('favouriteLimit')} · ${fav.length}/5</p><input data-team-search type="search" value="${esc(this._searchTeam)}" placeholder="${esc(this.t('searchTeam'))}" aria-label="${esc(this.t('searchTeam'))}" class="team-search"><div class="team-list">${(cached.teams||[]).map(team=>{
      const shown=this.resolveFixtureTeam(this.selectedLeague,team);
      const active=fav.some(c=>c.id===team.id&&c.league===(this.selectedLeague==='all'?this.previewLeague()?.league_code:this.selectedLeague));
      return `<div class="team-entry" data-team-name="${esc(team.name)}" ${this._searchTeam&&!team.name.toLocaleLowerCase().includes(this._searchTeam)?'hidden':''}>${shown.logo?`<img loading="lazy" src="${esc(shown.logo)}" alt="">`:'<span class="fn-badge-image-fallback" aria-hidden="true">⚽</span>'}<strong title="${esc(team.name)}">${esc(team.name)}</strong>${this.data.admin?`<button data-club="${esc(team.id)}" data-name="${esc(team.name)}" data-team-league="${esc(this.selectedLeague==='all'?this.previewLeague()?.league_code:this.selectedLeague)}" title="${this.t('favourites')}" aria-label="${esc(team.name)}: ${this.t('favourites')}" ${this.savingFavourite?'disabled':''}>${active?'★':'☆'}</button>`:''}</div>`;
    }).join('')}</div>`;
  }
  leaders(league=this.previewLeague()?.league_code) {
    if(!league)return `<div class="quiet">${this.t('selectLeague')}</div>`;
    const feed=this.leaderCache[league];
    if (!feed || feed.loading)return `<div class="quiet">${this.t('waiting')}</div>`;
    if (!feed.leaders?.length)return `<div class="quiet" role="status">${this.t('dataUnavailable')}${feed.errorMessage?`<p class="muted">ESPN: ${esc(feed.errorMessage)}</p>`:''}</div>`;
    return this.leaderTables(league);
  }
  modalMarkup() {
    if(!this.modal)return '';
    const m=this.modal;
    const title=m.type==='club'?this.t('clubOverview'):this.t('matchSummary');
    let contents='';
    if(m.loading)contents=`<p class="modal-loading">${this.t('loadingDetails')}</p>`;
    else if(m.error)contents=`<div class="empty">${this.t('noDetails')}</div>`;
    else if(m.type==='club'){
      const roster=m.roster||[];
      const facts=[
        [this.t('homeStadium'),m.stadium,'🏟'],
        [this.t('foundedYear'),m.founded_year,'📅'],
        [this.t('team'),m.abbreviation,'🔤'],
        [this.t('location'),m.location,'📍'],
      ].filter(([,value])=>value);
      contents=`<div class="detail-team-hero">
        <div class="detail-team-logo">${this.resolveFixtureTeam(m.league,m)?.logo?`<img src="${esc(this.resolveFixtureTeam(m.league,m).logo)}" alt="${esc(m.name)}">`:'⚽'}</div>
        <div class="detail-team-title"><span class="detail-kicker">${this.t('clubOverview')} · ${esc(m.league||'')}</span>
          <h2>${esc(m.name||this.t('team'))}</h2>
          ${m.location?`<p>${esc(m.location)}</p>`:''}
        </div>
      </div>
      ${facts.length?`<div class="detail-facts">${facts.map(([label,value,icon])=>`<div><span>${icon} ${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('')}</div>`:''}
      ${(m.links||[]).filter(l=>l.url).slice(0,2).map(l=>`<a class="detail-link" target="_blank" rel="noopener noreferrer" href="${esc(l.url)}">${esc(l.label||this.t('teamInfo'))} ↗</a>`).join('')}
      ${roster.length?`<section class="detail-section"><h3>👥 ${this.t('squad')} <small>(${roster.length})</small></h3>
        <div class="squad-grid">${roster.map(p=>`<div class="player-card">
          <span class="player-stat-icon standard" aria-hidden="true">♟</span>
          <div class="player-card-copy"><b>${esc(p.name)}</b>
            <span class="fn-club-player-meta">${fnPositionBadge(p.position_abbr||p.position)}${p.number?`<span>#${esc(p.number)}</span>`:''}${p.age?`<span>${esc(p.age)} ${this.locale==='vi'?'tuổi':'years'}</span>`:''}</span></div>
        </div>`).join('')}</div></section>`:''}`;
    } else {
      const candidateRaw=[...this.leagues().flatMap(l=>(l.fixtures||[]).map(f=>({...f,league:l.league_code}))),
        ...(this.monthData?.fixtures||[])].find(f=>String(f.id)===String(m.id)&&f.league===m.league);
      const candidate=candidateRaw?this.enrichFixture(candidateRaw):null;
      const teams=candidate?[candidate.home,candidate.away]:[];
      const liveScore=candidate?.state==='pre'?'VS':`${candidate?.home?.score??'–'} : ${candidate?.away?.score??'–'}`;
      const scoreboard=teams.length?`<div class="detail-match-score">
        <div>${teams[0]?.logo?`<img src="${esc(teams[0].logo)}" alt="">`:''}<strong>${esc(teams[0]?.name||'')}</strong></div>
        <div class="detail-score-value">${esc(liveScore)}<small>${esc(candidate?.status||'')}</small></div>
        <div>${teams[1]?.logo?`<img src="${esc(teams[1].logo)}" alt="">`:''}<strong>${esc(teams[1]?.name||'')}</strong></div>
      </div>`:'';
      const meta=[m.venue,m.attendance?`${this.t('attendance')}: ${m.attendance}`:'',m.weather,
        (m.officials||[]).map(o=>o.name).filter(Boolean).join(', ')].filter(Boolean);
      const events=fnTimelineNewestFirst(m.events||[]).map((event,index)=>{
        const kind=event.kind||'';
        const symbol=kind==='red_card'?'&#x1F7E5;':kind==='goal'?'⚽':kind==='card'?'🟨':kind==='substitution'?'🔁':kind==='start'?'▶':'•';
        return `<article class="event-item ${esc(kind)}">
          <div class="event-time">${esc(event.minute||'–')}</div>
          <div class="event-badge">${symbol}</div>
          <div class="event-content">${event.team?`<strong>${esc(event.team)}</strong>`:''}
            <p>${esc(event.description||'')}</p></div>
        </article>`;
      }).join('');
      const comparison=fnMatchStatComparison(m.teams||[],candidate);
      // Prefer ESPN's actual club crest from the match. When a summary omits
      // it, reuse the fixture/standing badge for the same team in this league.
      // Never infer a club from a different competition or invent a crest.
      const lookupMatchLogo=this.teamLogoLookup(m.league);
      const matchTeamLogo=(team)=>{
        if(!team)return '';
        const direct=fnESPNTeamLogo(team.logo||team.team_logo||'');
        if(direct)return direct;
        const id=String(team.team_id||team.id||'').trim();
        const name=team.team||team.name||'';
        const sources=[candidate?.home,candidate?.away,...(m.teams||[])].filter(t=>
          t && fnESPNTeamLogo(t.logo||t.team_logo||''));
        const idMatched=id?sources.find(t=>String(t.team_id||t.id||'')===id):null;
        const nameMatched=!idMatched&&name?sources.find(t=>fnTeamNameKey(t.team||t.name)===fnTeamNameKey(name)):null;
        const matched=idMatched||nameMatched;
        return fnESPNTeamLogo(matched?.logo||'')||lookupMatchLogo({team_id:id,team:name});
      };
      const crestMarkup=logo=>`${logo?`<img src="${esc(logo)}" alt="" loading="lazy" decoding="async">`:''}
        <span class="fn-crest-fallback" ${logo?'hidden':''} aria-hidden="true">${FN_NEUTRAL_CLUB_SVG}</span>`;
      const teamHeading=(side,team)=>{
        const fixtureTeam=side==='home'?candidate?.home:candidate?.away;
        const name=fixtureTeam?.name||team?.name||'—';
        const logo=matchTeamLogo(fixtureTeam)||matchTeamLogo(team);
        const role=side==='home'?(this.locale==='vi'?'Đội chủ nhà':'Home team'):
          (this.locale==='vi'?'Đội khách':'Away team');
        return `<span class="fn-stat-team-head" aria-label="${esc(`${role}: ${name}`)}">
          <span class="fn-stat-team-crest">${crestMarkup(logo)}</span>
          <strong title="${esc(name)}">${esc(name)}</strong></span>`;
      };
      const stats=comparison.rows.length?`<div class="fn-match-stat-block"><table class="fn-match-stat-table">
        <colgroup><col class="fn-stat-label-col"><col><col></colgroup>
        <thead><tr><th scope="col">${esc(this.locale==='vi'?'Thông tin':'Statistic')}</th>
          <th scope="col">${teamHeading('home',comparison.home)}</th>
          <th scope="col">${teamHeading('away',comparison.away)}</th></tr></thead>
        <tbody>${comparison.rows.map(row=>`<tr><th scope="row">${esc(row.label)}</th><td>${esc(row.home)}</td><td>${esc(row.away)}</td></tr>`).join('')}</tbody>
      </table></div>`:'';
      const playerRow=(p,roster=[])=>`<div class="fn-lineup-player">${fnPositionBadge(fnBestPosition(p,roster),true)}
        <div class="fn-lineup-identity"><strong>${esc(p.name)}</strong>${p.number?`<small>#${esc(p.number)}</small>`:''}</div></div>`;
      const lineups=(m.lineups||[]).filter(t=>t.players?.length).map(team=>{
        const starters=team.players.filter(p=>p.status!=='unlisted' && (p.starter||p.status==='starter'));
        const substitutes=team.players.filter(p=>p.status!=='unlisted' && !p.starter && p.status!=='starter');
        const explicitlyUnlisted=team.players.filter(p=>p.status==='unlisted');
        const calculated=fnSeasonUnlisted(team.players,m.seasonRosters?.[team.team_id]);
        const unlisted=calculated===null?explicitlyUnlisted:[...explicitlyUnlisted,...calculated];
        const section=(kind,title,players,empty)=>`<div class="fn-lineup-group fn-lineup-${kind}">
          <div class="fn-lineup-group-title"><strong>${esc(title)}</strong><span>${players.length}</span></div>
          ${players.length?`<div class="fn-lineup-players">${players.map(p=>playerRow(p,m.seasonRosters?.[team.team_id]||[])).join('')}</div>`:
          `<p class="fn-lineup-note">${esc(empty)}</p>`}</div>`;
        const badge=matchTeamLogo(team);
        return `<div class="lineup-team"><h4 class="fn-lineup-team-heading">
          <span class="fn-lineup-team-crest">${crestMarkup(badge)}</span>
          <span>${esc(team.team)}</span></h4>
          ${section('starting',this.locale==='vi'?'Đội hình xuất phát':'Starting XI',starters,this.locale==='vi'?'Chưa công bố':'Not announced')}
          ${section('bench',this.locale==='vi'?'Cầu thủ dự bị':'Substitutes',substitutes,this.locale==='vi'?'Chưa công bố':'Not announced')}
          ${section('unlisted',this.locale==='vi'?'Không có tên trong danh sách thi đấu':'Not named in match squad',unlisted,
            this.locale==='vi'?'ESPN chưa cung cấp đủ dữ liệu để xác nhận.':'ESPN has not provided enough data to confirm.')}
          ${calculated===null && !explicitlyUnlisted.length && m.rosterLoadState==='loading'?`<p class="fn-lineup-note">${esc(this.locale==='vi'?'Đang đối chiếu danh sách CLB…':'Comparing club roster…')}</p>`:''}
        </div>`;
      }).join('');
      contents=`${scoreboard}${meta.length?`<div class="match-metadata">${meta.map(item=>`<span>${esc(item)}</span>`).join('')}</div>`:''}
        ${events?`<section class="detail-section"><h3>⏱ ${this.t('events')} <small>(${(m.events||[]).length})</small></h3><div class="event-timeline">${events}</div></section>`:''}
        ${stats?`<section class="detail-section"><h3>📊 ${this.t('statistics')}</h3>${stats}</section>`:''}
        ${lineups?`<section class="detail-section"><h3>👥 ${this.t('squad')}</h3><div class="lineup-grid">${lineups}</div></section>`:''}
        ${!events&&!stats&&!lineups?`<div class="quiet">${this.t('noDetails')}</div>`:''}`;
    }
    return `<div class="modal-mask" data-close><div class="modal-body" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><h3>${m.type==='club'?'🏟':'⚽'} ${esc(title)}</h3><button class="modal-close" data-close>${this.t('close')} ×</button></div>
      <div class="modal-scroll">${contents}</div></div></div>`;
  }
  receiveLiveEvent(payload) {
    // A single HA WebSocket bus serves every Football News view, even when
    // the active tab/league is different. No browser-side ESPN polling.
    const data = alive(payload);
    if (!this.isConnected || !['goal','yellow','red'].includes(data.type) ||
        typeof data.event_key !== 'string' || !data.event_key ||
        !data.event_id || !data.league || this._liveSeen.has(data.event_key)) return;
    const published = ts(data.published_at);
    // HA events are not replayed on subscription. Allow for mobile clock
    // skew while still dropping exceptionally old upstream timestamps.
    if (published && Math.abs(Date.now() - published) > 6*3600000) return;
    this._liveSeen.add(data.event_key);
    if (this._liveSeen.size > 400) this._liveSeen.delete(this._liveSeen.values().next().value);
    this._liveQueue.push(data);
    this.fillLiveQueue();
    this.scheduleLiveExpiry();
    this.paintToasts();
  }
  fillLiveQueue() {
    // Keep three readable cards on mobile; queue additional simultaneous
    // match events instead of discarding them as the viewport fills.
    while (this._liveActive.size < 3 && this._liveQueue.length) {
      const next=this._liveQueue.shift();
      this._liveActive.set(next.event_key,{...next,expiresAt:Date.now()+FN_LIVE_POPUP_TTL_MS});
    }
  }
  dismissLivePopup(key) {
    this._liveActive.delete(key);
    this.fillLiveQueue();
    this.paintToasts();
    this.scheduleLiveExpiry();
  }
  scheduleLiveExpiry() {
    if (this._liveTimer) clearTimeout(this._liveTimer);
    this._liveTimer = null;
    if (!this.isConnected || !this._liveActive.size || typeof setTimeout !== 'function') return;
    const expiresAt = Math.min(...[...this._liveActive.values()].map(x=>x.expiresAt));
    this._liveTimer = setTimeout(() => {
      this._liveTimer=null;
      const now = Date.now();
      for (const [key,item] of this._liveActive) {
        if (item.expiresAt <= now) this._liveActive.delete(key);
      }
      this.fillLiveQueue();
      this.paintToasts();
      this.scheduleLiveExpiry();
    },Math.max(1,expiresAt-Date.now()));
  }
  livePopupMarkup() {
    if (!this._liveActive.size) return '';
    const safeLogo = source => typeof source === 'string' && /^https:\/\/[^\s"'<>]+$/.test(source) ? source : '';
    const clubMarkup = side => {
      const name=String(side?.name || this.t('team'));
      const logo=safeLogo(side?.logo);
      return `<div class="fn-live-club">${logo?`<img src="${esc(logo)}" alt="" loading="lazy" decoding="async">`:
        `<span class="fn-live-crest-fallback" aria-hidden="true">${esc(name.slice(0,1))}</span>`}
        <span title="${esc(name)}">${esc(name)}</span></div>`;
    };
    const score = x => Number.isInteger(x) && x >= 0 ? String(x) : '-';
    return [...this._liveActive.values()].reverse().map(item => {
      const type=item.type;
      const label=type==='goal'?this.t('liveGoal'):type==='yellow'?this.t('liveYellow'):this.t('liveRed');
      const symbol=type==='goal'?'&#9917;':type==='yellow'?'&#x1F7E8;':'&#x1F7E5;';
      const minute=String(item.minute || '').slice(0,18);
      const team=String(item.team || '').slice(0,120);
      const player=String(item.player || this.t('liveUnknown')).slice(0,150);
      return `<section class="fn-live-popup fn-live-popup--${type}" role="status" aria-label="${esc(label)}">
        <div class="fn-live-head"><span class="fn-live-pill"><i aria-hidden="true"></i> LIVE &nbsp; ${esc(label)}</span>
          ${minute?`<span class="fn-live-minute">${esc(minute)}</span>`:''}
          <button type="button" class="fn-live-close" data-live-dismiss="${esc(item.event_key)}" aria-label="${esc(this.t('close'))}">&#215;</button></div>
        <div class="fn-live-match">
          ${clubMarkup(alive(item.home))}
          <div class="fn-live-score"><b>${score(item.home?.score)} <span>:</span> ${score(item.away?.score)}</b><small>LIVE SCORE</small></div>
          ${clubMarkup(alive(item.away))}
        </div>
        <div class="fn-live-player"><span class="fn-live-event-icon" aria-hidden="true">${symbol}</span>
          <div><strong>${esc(player)}</strong><small>${esc(team || this.t('liveEventTeam'))}${minute?' &nbsp; &bull; &nbsp; '+esc(minute):''}</small></div></div>
        <div class="fn-live-foot"><span>${esc(item.league_name || item.league)}</span>
          <button type="button" data-detail="${esc(item.event_id)}" data-fixture-league="${esc(item.league)}">${esc(this.t('liveDetails'))} &#8594;</button></div>
      </section>`;
    }).join('');
  }
  syncToasts(statuses) {
    const now = Date.now();
    const signatures = new Set(statuses.map(item => `${item.key}|${item.message}`));
    // Once the underlying issue goes away, allow a future fresh occurrence.
    for (const signature of this._toastSeen) {
      if (!signatures.has(signature)) this._toastSeen.delete(signature);
    }
    for (const [signature, toast] of this._toastActive) {
      if (!signatures.has(signature) || toast.expiresAt <= now) this._toastActive.delete(signature);
    }
    for (const item of statuses) {
      const signature = `${item.key}|${item.message}`;
      if (!this._toastSeen.has(signature)) {
        this._toastSeen.add(signature);
        // A flapping network status may disappear for one render then return.
        // Do not turn that into a permanently visible sequence of new popups.
        if (now - (this._toastLastShown.get(signature) ?? -Infinity) >= 120000) {
          this._toastLastShown.set(signature, now);
          this._toastActive.set(signature, {...item, signature, expiresAt: now + FN_TOAST_TTL_MS});
        }
      }
    }
    // Limit session memory if an unstable source generates distinct messages.
    if (this._toastLastShown.size > 128) {
      for (const [signature, shownAt] of this._toastLastShown) {
        if (now - shownAt >= 120000) this._toastLastShown.delete(signature);
      }
    }
    this.scheduleToastExpiry();
  }
  scheduleToastExpiry() {
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = null;
    if (!this.isConnected || !this._toastActive.size || typeof setTimeout !== 'function') return;
    const expiry = Math.min(...[...this._toastActive.values()].map(toast => toast.expiresAt));
    this._toastTimer = setTimeout(() => {
      this._toastTimer = null;
      const now = Date.now();
      for (const [signature, toast] of this._toastActive) {
        if (toast.expiresAt <= now) this._toastActive.delete(signature);
      }
      this.paintToasts();
      this.scheduleToastExpiry();
    }, Math.max(1, expiry - Date.now()));
  }
  dismissToast(signature) {
    this._toastActive.delete(signature);
    this.paintToasts();
    this.scheduleToastExpiry();
  }
  paintToasts() {
    const stage = this.shadowRoot.querySelector?.('[data-toast-stage]');
    if (stage) stage.innerHTML = this.livePopupMarkup() + this.toastMarkup();
  }
  toastMarkup() {
    if (!this._toastActive.size) return '';
    const now = Date.now();
    const priority = {error:0, warning:1, cache:2, success:3, info:4};
    const toasts = [...this._toastActive.values()].sort((a,b) =>
      (priority[a.kind]??5)-(priority[b.kind]??5) || a.expiresAt-b.expiresAt);
    return toasts.map(toast => {
      const icon = {error:'!',warning:'!',cache:'⏳',success:'✓',info:'i'}[toast.kind] || 'i';
      const age = Math.min(FN_TOAST_TTL_MS, Math.max(0, FN_TOAST_TTL_MS-(toast.expiresAt-now)));
      const action = toast.action ? `<button type="button" class="fn-toast-action" data-reload-leagues ${this.setupBusy?'disabled':''}>${esc(toast.action)}</button>` : '';
      return `<section class="fn-toast fn-toast--${toast.kind}" role="${toast.kind==='error'?'alert':'status'}" aria-atomic="true">
        <span class="fn-toast-symbol" aria-hidden="true">${icon}</span>
        <div class="fn-toast-copy"><strong>${esc(toast.title)}</strong><p>${esc(toast.message)}</p>${action}</div>
        <button type="button" class="fn-toast-close" data-toast-dismiss="${esc(toast.signature)}" aria-label="${esc(this.t('close'))}" title="${esc(this.t('close'))}">×</button>
        <div class="fn-toast-track" aria-hidden="true"><span style="animation-delay:-${age}ms"></span></div>
      </section>`;
    }).join('');
  }
  // Reconcile the live DOM instead of destroying the ShadowRoot on every
  // WebSocket poll. Recreating <select>, .tablewrap and .modal-scroll nodes
  // cancels native dropdowns, mobile swipes and the user's reading position.
  patchNode(current, next) {
    // Keep the user-open autocomplete list alive during HA polling. Its options
    // belong to the in-progress keyboard interaction, not the ESPN snapshot.
    if (current.nodeType === 1 && current.hasAttribute('data-fixture-suggestions') &&
        this.tab === 'fixtures' &&
        this.shadowRoot.activeElement?.matches?.('[data-fixture-search]')) return;
    if (current.isEqualNode(next)) return;
    if (current.nodeType !== next.nodeType || current.nodeName !== next.nodeName) {
      current.replaceWith(next.cloneNode(true));
      return;
    }
    if (current.nodeType !== 1) {
      if (current.nodeValue !== next.nodeValue) current.nodeValue = next.nodeValue;
      return;
    }
    for (const name of current.getAttributeNames()) {
      if (!next.hasAttribute(name)) current.removeAttribute(name);
    }
    for (const attr of next.attributes) {
      if (current.getAttribute(attr.name) !== attr.value) current.setAttribute(attr.name, attr.value);
    }
    const wanted = next.childNodes;
    for (let i = 0; i < wanted.length; i++) {
      const existing = current.childNodes[i];
      if (!existing) current.appendChild(wanted[i].cloneNode(true));
      else this.patchNode(existing, wanted[i]);
    }
    while (current.childNodes.length > wanted.length) current.lastChild.remove();
    // The selected option is a property as well as an HTML attribute. Never
    // replace a focused native select; only correct a genuinely changed value.
    if (current.tagName === 'SELECT' && current.value !== next.value) current.value = next.value;
    // Avoid moving the text caret during filtering or mobile keyboard input.
    if ((current.tagName === 'INPUT' || current.tagName === 'TEXTAREA') &&
        this.shadowRoot.activeElement !== current && current.value !== next.value) {
      current.value = next.value;
    }
  }
  paintMarkup(markup) {
    const existing = this.shadowRoot.querySelector?.('.app');
    // Simple ShadowRoot mocks in the existing unit suite have no DOM parser.
    if (!existing || typeof document === 'undefined' || typeof document.createElement !== 'function') {
      const styles = `${STYLE}${MORE_STYLE}${UI_V8_STYLE}${PREVIEW_STYLE}${FN_FIRST_OPEN_STYLE}${ROUND_STYLE}${V12_STYLE}${V13_STYLE}${LEADER_LAYOUT_STYLES}${V18_BADGE_STYLES}${V19_RESPONSIVE_LEADERS}${V20_HEADING_STYLES}${FN_V23_DESIGN_STYLES}${FN_V24_FULL_REDESIGN_STYLES}${FN_V26_POLISH}${FN_V27_LAYOUT_POLISH}${FN_V29_LAYOUT_POLISH}${FN_V31_FIXTURE_POSTER}${FN_V32_TOAST_COMPACT}${FN_V33_INTERACTION_STYLES}${FN_LIVE_POPUP_STYLES}${FN_DIAGNOSTIC_STYLES}${FN_FAVOURITE_OVERVIEW_STYLES}${FN_MATCH_DETAIL_V34_STYLES}${FN_MATCH_DETAIL_V35_STYLES}${FN_V39_TEAM_LOGO_STYLES}`;
      this.shadowRoot.innerHTML = `<style>${styles}</style>${markup}`;
      this._renderedView = `${this.tab}|${this.selectedLeague}`;
      this._renderedModal = this.modal ? `${this.modal.type}|${this.modal.id||this.modal.team_id||''}` : '';
      return;
    }
    // The real page never reconstructs its CSS or shell after first mount.
    // Reading/restoring scroll offsets also protects a moved scroll container
    // if a section is inserted or removed during an ESPN refresh.
    const regionSelector = '.tablewrap,.modal-scroll,.stadium-rail-nav,.league-bar';
    const before = [...this.shadowRoot.querySelectorAll(regionSelector)].map(node=>({
      name:node.classList.contains('modal-scroll')?'modal':node.classList.contains('tablewrap')?'table':
        node.classList.contains('league-bar')?'league':'navigation',
      left:node.scrollLeft,top:node.scrollTop
    }));
    const previousView = this._renderedView;
    const previousModal = this._renderedModal;
    const template = document.createElement('template');
    template.innerHTML = markup;
    const next = template.content.firstElementChild;
    if (!next) throw new Error('Football News panel markup is empty');
    this.patchNode(existing, next);
    const view = `${this.tab}|${this.selectedLeague}`;
    const modal = this.modal ? `${this.modal.type}|${this.modal.id||this.modal.team_id||''}` : '';
    const after = [...this.shadowRoot.querySelectorAll(regionSelector)];
    const counts = {modal:0,table:0,league:0,navigation:0};
    const old = new Map();
    for (const entry of before) {
      const index=counts[entry.name]++;
      old.set(`${entry.name}:${index}`,entry);
    }
    for (const key of Object.keys(counts)) counts[key]=0;
    for (const node of after) {
      const name=node.classList.contains('modal-scroll')?'modal':node.classList.contains('tablewrap')?'table':
        node.classList.contains('league-bar')?'league':'navigation';
      const saved=old.get(`${name}:${counts[name]++}`);
      if (!saved || (name==='modal' ? !modal || modal!==previousModal : view!==previousView)) continue;
      if (node.scrollLeft !== saved.left) node.scrollLeft=saved.left;
      if (node.scrollTop !== saved.top) node.scrollTop=saved.top;
    }
    this._renderedView=view;
    this._renderedModal=modal;
  }
  render() {
    try {
      this.renderContent();
    } catch (error) {
      console.error('Football News UI rendering error', error);
      this._renderedView = null;
      this._renderedModal = null;
      this.shadowRoot.innerHTML = `<style>:host{display:block;min-height:80vh;background:#170b10;color:#fff3e9;font:16px system-ui;padding:32px;box-sizing:border-box}a{color:#ffd24c}</style><h1>⚽ Football News</h1><p>Không thể hiển thị dữ liệu. Vui lòng làm mới trang và kiểm tra log trình duyệt (F12).</p><p>Unable to display this panel; inspect the browser console.</p>`;
    }
  }
  renderContent() {
    const combined=this.merged();
    const fixtures=combined.fixtures;
    const live=fixtures.filter(f=>f.state==='in' && (f.source!=='live2sport' || (f.observed_at && Date.now()-ts(f.observed_at)<600000 && Date.now()-ts(f.observed_at)>-120000)));
    const future=fixtures.filter(f=>f.state==='pre');
    const results=fixtures.filter(f=>f.state==='post').reverse();
    const news=combined.news;
    const leagueRows=this.leagues();
    let body='';
    // Only the overview uses preview-card headings. A full-page view is already
    // identified by the Content dropdown; never render a second identical title.
    const overviewSection=(title,items,markup,tab)=>items?.length?this.card(title,markup,tab):'';
    const fullView=(markup)=>`<div class="full-view-content" data-full-view="${esc(this.tab)}">${markup}</div>`;
    switch(this.tab){
      case 'overview':
        body=this.overviewCards(combined)+
          overviewSection('⚡ '+this.t('ongoing'),live,this.matches(live.slice(0,4)),'live')+
          overviewSection('⭐ '+this.t('clubs'),combined.favouriteFixtures.filter(f=>f.state!=='post'),this.matches(combined.favouriteFixtures.filter(f=>f.state!=='post').slice(0,2)),'clubs')+
          overviewSection('📰 '+this.t('latest'),news,this.news(news.slice(0,2)),'news');
        break;
      case 'live':{
        const feedErrors=leagueRows.flatMap(l=>(l.errors||[]).filter(e=>/fixtures|calendar|scoreboard/i.test(e)));
        const externalLive=fixtures.some(f=>f.source==='live2sport');
        const attribution=externalLive?'<p class="quiet">Tỷ số cập nhật từ <a href="https://live2sport.com/" target="_blank" rel="noopener noreferrer">Live2Sport</a> (nguồn độc lập, làm mới khoảng 60 giây). Không có diễn biến chi tiết ESPN.</p>':'';
        body=live.length?fullView(this.matches(live)+attribution):
          (this._liveBusy?`<div class="quiet" role="status">Đang kiểm tra các trận Live qua Home Assistant…</div>`:
           (this._liveError||feedErrors.length)?`<section class="warn" role="status">Chưa thể xác minh dữ liệu Live từ các nguồn tỷ số. Lịch đã lưu có thể chưa đầy đủ. ${esc(this._liveError||feedErrors.slice(0,2).join(' · '))}</section>${attribution}`:attribution);
        break;
      }
      case 'fixtures':{
        const exactMonth=this.monthData?.league===this.selectedLeague &&
          this.monthData?.month===this.monthValue?this.monthData:null;
        const localRows=fixtures.filter(f=>typeof f.kickoff==='string'&&
          f.kickoff.slice(0,7)===this.monthValue);
        const monthly=exactMonth||{month:this.monthValue,league:this.selectedLeague,
          source:'server_snapshot',fixtures:localRows,loading:false};
        const monthlyControls=`<div class="month-controls"><input data-month-input type="month" value="${esc(this.monthValue)}" class="fn-select" aria-label="${this.t('monthTitle')}"><button class="refresh" data-month-fetch>${this.t('monthLoad')}</button></div>`;
        // Never show an old November round underneath the selected December
        // calendar: match the navigation to the selected month, including
        // data freshly fetched from HA's ESPN provider.
        body=this.roundFixtureMarkup(monthly.fixtures?.length?monthly.fixtures:localRows);
        const sourceMessage=monthly.source==='ha_store_open_matchday'?'HA Store (open-matchday, lịch theo ngày, không Live)':
          monthly.source==='open_matchday'?'open-matchday (lịch cập nhật hằng ngày, không Live)':
          monthly.source==='ha_store_fpl'?'HA Store (lịch dự phòng FPL, không có Live)':
          monthly.source==='fpl_mirror'?'FPL mirror (lịch dự phòng, không có Live)':
          monthly.source==='espn'?'ESPN':
          monthly.source==='mixed'?'ESPN + HA Store':
          monthly.source==='ha_store'?'HA Store':'Dữ liệu đã nhận từ Home Assistant';
        body+=this.card('📆 '+this.t('monthTitle'),monthlyControls+
          `<div class="quiet">Nguồn: ${esc(sourceMessage)} · ${esc(this.monthValue)} · ${monthly.fixtures?.length||0} trận${monthly.partial?' · dữ liệu một phần':''}${['open_matchday','ha_store_open_matchday'].includes(monthly.source)?` · <a href="https://github.com/oladeeayo/open-matchday" target="_blank" rel="noreferrer noopener">open-matchday</a>`:''}</div>`+
          (monthly?.loading?`<div class="quiet" role="status">${this.t('waiting')} · lịch đã lưu vẫn hiển thị</div>`:'')+
          (monthly?.fixtures?.length?this.matches(monthly.fixtures.slice(0,this.monthLimit).map(f=>({
             ...f,league_name:f.league_name||leagueRows.find(l=>l.league_code===f.league)?.name||f.league})))+
             (monthly.fixtures.length>this.monthLimit?`<div class="month-more"><button class="refresh" data-month-more>${this.t('showMore')} (${Math.min(this.monthLimit,monthly.fixtures.length)}/${monthly.fixtures.length})</button></div>`:''):
           monthly?.error?`<div class="warn" role="alert">${esc(monthly.message||this.t('lookupError'))}</div>`:
           !monthly.loading?`<div class="quiet">${exactMonth&&!exactMonth.cached_only?this.t('noMonthFixtures'):'Chưa có lịch lưu cho tháng này. Nhấn Xem tháng để kiểm tra nguồn lịch.'}</div>`:'')+
          (monthly?.errors?.length?`<p class="warn">${this.t('monthPartErrors')}: ${esc(monthly.errors.join(' · '))}</p>`:''));
        break;
      }
      case 'results':body=results.length?fullView(this.matches(results)):'';break;
      case 'table':{
        const league=this.previewLeague()?.league_code;
        const standings= this.selectedLeague==='all' && league ?
          (this.previewLeague()?.standings||[]):combined.standings;
        body=standings.length?fullView(this.standings(standings)):'';
        if(league){
          const leaders=this.leaderTables(league);
          if(leaders)body+=this.card('🥇 '+this.t('leaders'),leaders,'leaders',league);
        }
        break;
      }
      case 'leaders':{
        const league=this.previewLeague()?.league_code;
        const leaders=this.leaderCache[league];
        if(league && (!leaders || leaders.loading || leaders.error || leaders.leaders?.length))
          body=this.leaders(league);
        break;
      }
      case 'clubs':body=this.clubs(fixtures,combined.standings)+
        (this.selectedLeague==='all'?'':this.card('🏟 '+this.t('teamDirectory'),this.teamDirectory()));break;
      case 'news':body=news.length?fullView(this.news(news)):'';break;
      case 'settings':body=`<div class="notice">${this.t('configure')} <b>${this.t('integrations')} → Football News → Configure</b>.<p>${this.t('alertHint')}</p>${this.data.admin?`<button class="setup-action" data-quick-setup ${this.setupBusy?'disabled':''}>⚡ ${this.t('quickSetup')}</button>`:''}<p><a href="/config/integrations/dashboard">${this.t('setupLink')} ↗</a></p></div>`;break;
    }
    const inactive=leagueRows.filter(l=>!l.runtime_loaded);
    const errors=leagueRows.flatMap(l=>l.errors||[]);
    const showSetupGuide = leagueRows.length===0 && !this._registryPending;
    // A valid HA fixture feed can contain zero Live matches. That is a
    // completed result, not an unfinished restoration. Other feeds may still
    // be hydrating; never turn that background work into a permanent Live spinner.
    const liveFeedReady = this.tab==='live' && !this._registryPending &&
      this._receivedSnapshot && leagueRows.length>0 && leagueRows.some(l=>
        l.attempted===true || (l.fixtures||[]).length>0 ||
        !!l.updated_at?.fixtures || (l.cache_info?.restored_datasets||[]).includes('fixtures'));
    // Setup instructions are actionable page content, not a transient status.
    const setupNotice=showSetupGuide?
      `<section class="setup-guide"><h3>🏟 ${this.t('setupTitle')}</h3><p>${this.t('setupDetails')}</p>${this.data.admin?`<button class="setup-action" data-quick-setup ${this.setupBusy?'disabled':''}>⚡ ${this.t('quickSetup')}</button>`:''}<a class="setup-anchor" href="/config/integrations/dashboard">${this.t('setupLink')} ↗</a></section>`:'';
    const bootstrapNotice = this._registryPending && !leagueRows.length && this.tab!=='overview'?
      `<section class="fn-ha-diagnostic" role="status">Đang tìm dữ liệu trên Home Assistant · Backend: ${esc(this._serverVersion||'chưa phản hồi')} · ${esc(this._serverStatus?`Giải cấu hình: ${this._serverStatus.native_entries}, cache hợp lệ: ${this._serverStatus.restored_feeds}`:(this.error||'đang kết nối'))} <button type="button" data-restore-cache>Đọc lại cache HA</button></section>`:'';
    const hasCachedFeed=leagueRows.some(l=>["fixtures","standings","news"].some(k=>(l[k]||[]).length));
    const noSavedData = leagueRows.length>0 && !hasCachedFeed && this._cacheState==='empty';
    const cachedLeaders=this.leaderCache[this.previewLeague()?.league_code]?.from_cache;
    const notices=[];
    const addToast=(key,kind,title,message,action='')=>notices.push({key,kind,title,message,action});
    if(this._registryPending && !leagueRows.length) addToast('registry','info',
      this.locale==='vi'?'Đang đồng bộ giải đấu':'Synchronizing leagues',
      this.locale==='vi'?'Đang kết nối danh sách giải đấu từ Home Assistant.':'Connecting to Home Assistant league registry.');
    if(inactive.length) addToast('inactive','warning',
      this.locale==='vi'?'Giải đấu chưa hoạt động':'Inactive competitions',
      `${this.t('inactiveLeagues')}: ${inactive.length}/${leagueRows.length} (${inactive.map(l=>`${l.name}: ${l.entry_state||'unknown'}`).join(' · ')})`,
      this.data.admin?`↻ ${this.t('repairLeagues')}`:'');
    if(errors.length) addToast('source','warning',
      this.locale==='vi'?'Nguồn ESPN tạm gián đoạn':'ESPN data source issue',
      hasCachedFeed?
        (this.locale==='vi'?'Dữ liệu đã lưu vẫn hiển thị. Hệ thống đang tự kết nối lại.':'Saved data remains visible while the connection retries.'):
        `${this.t('error')}: ${errors.slice(0,3).join(' · ')}`);
    if(this.error) addToast('connection','error',this.t('error'),
      `${this.error}. ${this.t('connectionHelp')}`);
    if(leagueRows.length && leagueRows.every(l=>!l.ready) && !errors.length && !inactive.length)
      addToast('pending','info',this.locale==='vi'?'Đang cập nhật dữ liệu':'Loading data',this.t('waiting'));
    if(this._showingCached && leagueRows.length) addToast('snapshot','cache',
      this.locale==='vi'?'Đang dùng dữ liệu lưu tạm':'Showing cached data',
      `${this._snapshotAt ? `${this.date(new Date(this._snapshotAt).toISOString())}. ` : ''}${this._espnWaitSeconds>0?'Đang ưu tiên cache Home Assistant; ESPN tự cập nhật sau.':(this.locale==='vi'?'Đang thử kết nối lại với ESPN.':'Retrying the ESPN connection.')}`);
    if(cachedLeaders)
      addToast('leaders','cache',this.locale==='vi'?'Thống kê cầu thủ từ cache':'Cached player statistics',
        this.locale==='vi'?'Đang chờ ESPN cập nhật dữ liệu cầu thủ.':'Waiting for updated player statistics from ESPN.');
    if(this.saveStatus) addToast('save',this.saveStatus.ok?'success':'error',
      this.saveStatus.ok?(this.locale==='vi'?'Đã lưu thành công':'Saved successfully'):(this.locale==='vi'?'Không thể lưu':'Could not save'),
      this.saveStatus.message);
    if(this.setupState) addToast('setup','info',
      this.locale==='vi'?'Trạng thái cấu hình':'Configuration status',this.setupState);
    this.syncToasts(notices);
    const selectOptions=VIEW_KEYS.map(key=>`<option value="${key}" ${this.tab===key?'selected':''}>${VIEW_ICONS[key]} ${esc(this.t(key))}</option>`).join('');
    const leagueOptions=leagueRows.map(l=>`<option value="${esc(l.league_code)}" ${this.selectedLeague===l.league_code?'selected':''}>${esc(l.name)}</option>`).join('');
    const counts=[live.length?`<div class="metric"><span class="deco">⚡</span><span class="num">${live.length}</span><span class="key">${this.t('live')}</span></div>`:'',
      future.length?`<div class="metric"><span class="deco">🗓</span><span class="num">${future.length}</span><span class="key">${this.t('fixtures')}</span></div>`:'',
      news.length?`<div class="metric"><span class="deco">📰</span><span class="num">${news.length}</span><span class="key">${this.t('news')}</span></div>`:''].join('');
    const showFavouriteShortcut=false;
    const favourites=this.clubsForSelectedLeague();
    this.paintMarkup(`<div class="app" data-fn-theme="${esc(this.themeForLeague())}">
        <div class="stadium-layout">
          <aside class="stadium-rail" aria-label="${esc(this.t('viewLabel'))}">
            <div class="stadium-rail-top"><div class="stadium-rail-logo"><img src="/football_news/icon.png" alt="Football News"></div></div>
            <nav class="stadium-rail-nav" aria-label="Football News">${this.railNav()}</nav>
            <div class="stadium-rail-status"><i aria-hidden="true"></i><span>ESPN</span></div>
          </aside>
          <div class="stadium-workspace">
            <div class="fn-toast-stage" data-toast-stage aria-label="${esc(this.locale==='vi'?'Thông báo Football News':'Football News notifications')}">${this.livePopupMarkup()}${this.toastMarkup()}</div>
            <header class="ha-toolbar">
              <div class="toolbar-brand">
                <button class="menu-button" data-menu title="${this.t('openSidebar')}" aria-label="${this.t('openSidebar')}">☰</button>
                <img class="toolbar-logo" src="/football_news/icon.png" alt="">
                <strong>Football News</strong>
              </div>
              <span class="stadium-top-kicker">Stadium Night</span>
              <div class="toolbar-actions">
                ${this.themeSwitcher()}
                <button class="refresh-icon" data-toggle-diagnostics title="Log chẩn đoán Football News" aria-label="Log chẩn đoán" style="font-size:14px">LOG</button>
                <button class="refresh-icon" data-refresh title="${this.t('refresh')}" aria-label="${this.t('refresh')}">↻</button>
              </div>
            </header>
            <div class="shell"><main class="main">
              ${this.leagueMasthead(selectOptions,leagueOptions)}
              ${this.diagnosticMarkup()}
              <div class="stadium-body">
                <div class="fn-page-view">
      ${this.tab==='clubs'?`<div class="fav-launch"><small>${favourites.length}/5 ${this.t('favourites')}</small></div>`:''}
      ${setupNotice}${bootstrapNotice}
      ${body||(!setupNotice && noSavedData?
        `<section class="fn-hydration" role="status" aria-live="polite"><div><strong>${esc(this.locale==='vi'?'Chưa có dữ liệu đã lưu trên Home Assistant':'No saved Home Assistant data yet')}</strong><p>${esc(this._espnWaitSeconds>0?`Lần đầu cài đặt hoặc cache không còn hợp lệ. Đang ưu tiên kiểm tra HA Store; ESPN sẽ được thử sau khoảng ${Math.ceil(this._espnWaitSeconds)} giây. Bạn có thể ở nguyên trang.`:'Đã kiểm tra HA Store nhưng chưa có dữ liệu hợp lệ. Đang chờ ESPN đồng bộ lần đầu; trang sẽ tự hiển thị khi nhận được kết quả.')}</p><button type="button" data-restore-cache>Đọc lại cache HA</button></div></section>`:
        !setupNotice && !liveFeedReady && (this._needsHydration || this.tab==='overview')?
        `<section class="fn-hydration" role="status" aria-live="polite"><span class="fn-hydration-spinner" aria-hidden="true"></span><div><strong>${esc(this.locale==='vi'?'Đang khôi phục dữ liệu từ Home Assistant':'Restoring data from Home Assistant')}</strong><p>${esc(this.locale==='vi'?'Đang đọc dữ liệu đã lưu trên HA. Trang tự thử lại nếu giải đấu chưa sẵn sàng, không cần thoát ra vào lại.':'Reading the HA-saved snapshot. This page retries automatically without navigation.')}</p><button type="button" data-restore-cache>${esc(this.locale==='vi'?'Đọc lại dữ liệu đã lưu':'Retry saved data')}</button> <button type="button" data-toggle-diagnostics>Log chẩn đoán</button><p class="fn-ha-status">${esc(this.locale==='vi'?'Trạng thái máy chủ':'Server status')}: ${esc(this._serverVersion||'chưa phản hồi')} · ${esc(this._serverStatus?`Giải HA: ${this._serverStatus.native_entries}; cache có dữ liệu: ${this._serverStatus.restored_feeds}`:(this.error||this.haConnectionDiagnostic()))}</p>${this._serverVersion && this._serverVersion!=='2026.12.07.1'?`<p class="warn">Phiên bản frontend/backend không khớp. Hãy khởi động lại HA và xóa cache trang.</p>`:''}</div></section>`:
        `<div class="quiet">${esc(this.t(this.tab==='live'?'noLive':'none'))}</div>`)}
                </div>
                <div class="fn-dialog-host">${this.modalMarkup()}</div>
              </div>
            </main></div>
          </div>
        </div>
      </div>`);
  }
}
const FN_FIRST_OPEN_STYLE = `
.fn-trace{max-width:100%;margin:12px 2vw;padding:12px;border:1px solid var(--fn-border);border-radius:12px;background:var(--fn-card);color:var(--fn-text)}
.fn-trace-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:9px}
.fn-trace-bar button{border:1px solid var(--skin-primary);background:transparent;color:inherit;border-radius:8px;padding:6px 10px;cursor:pointer}
.fn-trace pre{font:11px/1.5 ui-monospace,monospace;max-height:270px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--fn-muted)}
.fn-hydration{display:flex;align-items:flex-start;gap:17px;max-width:650px;margin:18px auto;
 padding:22px;border:1px solid var(--fn-border);border-radius:17px;background:var(--fn-card);color:var(--fn-text)}
.fn-hydration p{margin:6px 0 14px;color:var(--fn-muted);line-height:1.55}
.fn-hydration button{border:1px solid var(--skin-primary);background:var(--fn-bg);color:var(--fn-text);border-radius:9px;padding:8px 16px}
.fn-hydration-spinner{display:inline-block;flex:0 0 22px;width:22px;height:22px;border:3px solid var(--fn-border);
 border-top-color:var(--skin-primary);border-radius:50%;animation:fn-hydrate-spin .9s linear infinite}
@keyframes fn-hydrate-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.fn-hydration-spinner{animation:none}}
`;
const ROUND_STYLE = `.round-navigation{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:4px 0 18px;padding:10px;border:1px solid var(--fn-border);border-radius:14px;background:var(--fn-card)}.round-navigation strong{font-size:16px;text-align:center}.round-navigation small{color:var(--fn-muted);font-weight:400}.round-navigation button{min-width:44px;min-height:44px;border:1px solid var(--fn-border);border-radius:10px;background:var(--fn-card);color:var(--fn-text);font-size:28px}.round-navigation button:disabled{opacity:.3}.fixture-search-label{display:block;color:var(--fn-muted);margin:8px 0}.section-content{margin:0 0 18px}.section-content .tiles{grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}.section-content .match{min-width:0}.preview-mini-game{min-width:0}`;
const V12_STYLE = `
/* Keep month selection clearly separated from the fixture cards. */
.tiles + .block, .round-navigation + .block{margin-top:26px}
/* Team cards keep columns intact on narrow Android webviews. */
.club-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:14px;margin:0 0 22px;width:100%}
.club-profile-card{min-width:0;max-width:100%;border:1px solid var(--fn-border);border-radius:18px;background:var(--fn-card);padding:17px;overflow:hidden;display:flex;flex-direction:column;gap:14px}
.club-profile-main{display:grid;grid-template-columns:82px minmax(0,1fr);gap:14px;align-items:center;min-width:0}
.club-badge{width:82px;height:82px;background:var(--fn-bg);border:1px solid var(--fn-border);border-radius:18px;display:flex;align-items:center;justify-content:center;font-size:34px;padding:10px}
.club-badge img{width:100%;height:100%;object-fit:contain}
.club-profile-intro{min-width:0;max-width:100%}.club-profile-intro h3{font-size:clamp(18px,3vw,22px);line-height:1.2;margin:6px 0 8px;white-space:normal;overflow-wrap:break-word;word-break:normal;hyphens:auto;color:var(--fn-text)}
.club-competition{color:var(--fn-gold);font-size:12px;font-weight:700;overflow-wrap:anywhere}
.club-meta{display:flex;flex-wrap:wrap;gap:5px 11px;color:var(--fn-muted);font-size:12px;line-height:1.5}.club-meta span{max-width:100%;overflow-wrap:break-word}
.club-profile-actions{display:flex;gap:9px;align-items:center;justify-content:space-between;border-top:1px solid var(--fn-border);padding-top:12px}
.club-detail-button,.club-remove{border:1px solid var(--fn-border);border-radius:10px;padding:9px 13px;background:var(--fn-bg);color:var(--fn-text);font-weight:700}
.club-detail-button{flex:1}.club-remove{flex:0 0 46px;color:var(--fn-gold);font-size:22px}
/* Cards, not redundant page-level titles. Subsections have intentional headings. */
.section-content{width:100%;max-width:100%;min-width:0;margin:0 0 24px}
.section-content .tiles{width:100%}.section-content .match{min-width:0}
.month-controls{margin-top:15px;margin-bottom:20px}.month-controls+.quiet{margin-top:14px}
/* Top three players, no invented scores. */
.scorer-podium{display:grid;grid-template-columns:1fr;gap:11px}
.scorer-rank{display:grid;grid-template-columns:26px minmax(0,1fr);gap:10px;align-items:center;min-width:0;padding:9px 0;border-bottom:1px solid var(--fn-border)}
.scorer-rank:last-child{border-bottom:0}.scorer-place{width:27px;height:27px;display:grid;place-items:center;border-radius:50%;font-weight:900;background:var(--fn-gold);color:#271007}
.scorer-rank .preview-player{min-width:0}.scorer-rank .preview-player img{width:44px;height:44px}.scorer-rank .preview-player .stat-value{font-size:15px}
/* Accessible responsive match/club details; respect Home Assistant light/dark tokens. */
.modal-mask{padding:clamp(8px,2vw,20px);background:#060609c9;z-index:9999;align-items:center}
.modal-body{max-width:min(840px,100%);width:100%;height:auto;max-height:min(90dvh,950px);overflow:hidden;display:flex;flex-direction:column;padding:0;border-radius:20px;background:var(--fn-card);border:1px solid var(--fn-border);color:var(--fn-text)}
.modal-head{padding:17px 20px;align-items:center;border-bottom:1px solid var(--fn-border);position:relative;z-index:1;flex:0 0 auto}
.modal-head h3{color:var(--fn-text);font-size:clamp(17px,3.3vw,21px)}
.modal-close{min-height:40px;white-space:nowrap;padding:8px 12px;background:var(--fn-bg);color:var(--fn-text)}
.modal-scroll{overflow-y:auto;overscroll-behavior:contain;padding:18px 20px 28px;min-height:0}
.detail-team-hero{display:grid;grid-template-columns:clamp(80px,16vw,126px) minmax(0,1fr);gap:18px;align-items:center;padding:16px;border:1px solid var(--fn-border);border-radius:16px;background:var(--fn-bg)}
.detail-team-logo{width:100%;aspect-ratio:1;border-radius:14px;background:var(--fn-card);display:flex;align-items:center;justify-content:center;padding:10px;font-size:42px}
.detail-team-logo img{max-width:100%;max-height:100%;object-fit:contain}
.detail-team-title{min-width:0}.detail-team-title h2{font-size:clamp(20px,4.3vw,30px);margin:4px 0;line-height:1.16;overflow-wrap:break-word}.detail-team-title p{color:var(--fn-muted);margin:4px 0}
.detail-kicker{display:block;color:var(--fn-gold);font-weight:750;font-size:11px;text-transform:uppercase;letter-spacing:.6px}
.detail-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:16px 0}
.detail-facts>div{min-width:0;border:1px solid var(--fn-border);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:5px}
.detail-facts span{color:var(--fn-muted);font-size:12px}.detail-facts strong{overflow-wrap:break-word;font-size:15px}
.detail-link{display:inline-flex;margin:0 12px 8px 0;color:var(--fn-gold)}
.detail-section{margin-top:24px}.detail-section h3{font-size:19px;display:flex;align-items:center;gap:8px;color:var(--fn-text);margin:0 0 14px}.detail-section h3 small{font-size:12px;color:var(--fn-muted)}
.squad-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.player-card{display:flex;align-items:center;gap:10px;min-width:0;border:1px solid var(--fn-border);border-radius:12px;padding:10px}
.player-avatar{width:44px;height:44px;flex:0 0 44px;border-radius:50%;background:var(--fn-bg);display:grid;place-items:center;overflow:hidden}.player-avatar img{width:100%;height:100%;object-fit:cover}
.player-card-copy{min-width:0;display:flex;flex-direction:column}.player-card-copy b{font-size:13px;overflow-wrap:break-word;line-height:1.35}.player-card-copy span{font-size:12px;color:var(--fn-muted)}
.detail-match-score{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center;text-align:center;background:var(--fn-bg);border:1px solid var(--fn-border);padding:16px 10px;border-radius:16px}
.detail-match-score>div{min-width:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:7px}
.detail-match-score img{width:clamp(42px,11vw,68px);height:clamp(42px,11vw,68px);object-fit:contain}
.detail-match-score strong{font-size:clamp(12px,2.8vw,17px);overflow-wrap:break-word;line-height:1.25}
.detail-score-value{color:var(--fn-text);font-weight:900;font-size:clamp(19px,4.5vw,30px);white-space:nowrap}
.detail-score-value small{font-size:11px;font-weight:500;white-space:normal;color:var(--fn-muted)}
.match-metadata{display:flex;flex-wrap:wrap;gap:6px;margin-top:11px}.match-metadata span{border:1px solid var(--fn-border);border-radius:20px;padding:5px 10px;font-size:12px;color:var(--fn-muted)}
.event-timeline{position:relative;display:flex;flex-direction:column;gap:10px;margin:0;padding:0}
.event-item{display:grid;grid-template-columns:42px 32px minmax(0,1fr);gap:9px;align-items:start;min-width:0}
.event-time{color:var(--fn-gold);font-weight:850;font-size:14px;text-align:right;padding-top:11px}
.event-badge{position:relative;z-index:1;min-width:32px;height:32px;display:grid;place-items:center;border-radius:50%;background:var(--fn-bg);border:1px solid var(--fn-border)}
.event-content{min-width:0;border:1px solid var(--fn-border);border-radius:11px;padding:10px 12px;background:var(--fn-bg)}
.event-content strong{font-size:12px;color:var(--fn-gold)}.event-content p{margin:5px 0 0;overflow-wrap:break-word;line-height:1.6;color:var(--fn-text)}
.detail-stat-grid,.lineup-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.detail-stat-team,.lineup-team{min-width:0;border:1px solid var(--fn-border);border-radius:12px;padding:12px}
.detail-stat-team h4,.lineup-team h4{margin:0 0 8px;color:var(--fn-text)}
.detail-stat-row{display:flex;gap:12px;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--fn-border);font-size:13px;color:var(--fn-muted)}
.detail-stat-row b{color:var(--fn-text);white-space:nowrap}
.lineup-players{display:flex;flex-direction:column;gap:7px}.lineup-players span{padding:7px 0;border-bottom:1px solid var(--fn-border);overflow-wrap:break-word}.lineup-players small{color:var(--fn-muted)}
@media(max-width:600px){.club-profile-main{grid-template-columns:70px minmax(0,1fr);gap:11px}.club-badge{width:70px;height:70px}.club-profile-card{padding:13px}.club-profile-actions{gap:7px}
.modal-mask{padding:5px}.modal-body{max-height:calc(100dvh - 12px);border-radius:15px}.modal-head{padding:12px 13px}.modal-scroll{padding:12px 13px 24px}
.detail-facts,.detail-stat-grid,.lineup-grid,.squad-grid{grid-template-columns:minmax(0,1fr)}.event-item{grid-template-columns:32px 28px minmax(0,1fr);gap:6px}.event-time{font-size:12px}.event-badge{width:28px;height:28px;min-width:28px}
}
@media(max-width:350px){.club-profile-main{grid-template-columns:60px minmax(0,1fr)}.club-badge{width:60px;height:60px}.club-profile-intro h3{font-size:17px}}
`;
const LEADER_LAYOUT_STYLES = `
/* Responsive leaderboards: rank, local icon, name/club and statistic. */
.leader-section{min-width:0;margin:0 0 15px;padding:15px 16px;border-radius:16px;border:1px solid var(--fn-border);background:var(--fn-card);color:var(--fn-text)}
.leader-section h4{margin:0 0 12px;font-size:clamp(17px,3.8vw,21px);font-weight:800;color:var(--fn-text)}
.leader-entry{display:grid;grid-template-columns:24px 54px minmax(0,1fr) minmax(28px,max-content);gap:12px;align-items:center;padding:12px 0;min-width:0;border-bottom:1px solid var(--fn-border)}
.leader-entry:last-child{border-bottom:0;padding-bottom:3px}
.leader-rank{color:var(--fn-muted);font-size:16px;font-weight:800;text-align:center}
.player-info{min-width:0;display:flex;flex-direction:column;gap:3px;overflow-wrap:break-word}
.player-info strong{color:var(--fn-text);font-size:clamp(13px,3.25vw,16px);line-height:1.3}
.player-info small{color:var(--fn-muted);font-size:12px;line-height:1.35}
.leader-entry .value{justify-self:end;font-size:clamp(19px,5vw,25px);font-weight:850;color:var(--fn-text);font-variant-numeric:tabular-nums}
.overview-leader-entry{display:grid;grid-template-columns:28px 48px minmax(0,1fr) minmax(20px,max-content);gap:10px;width:100%;align-items:center;padding:12px 0}
.overview-leader-entry .player-info{min-width:0;overflow-wrap:break-word}
.overview-leader-entry .value{justify-self:end;text-align:right;white-space:nowrap;color:var(--fn-gold);font-size:clamp(19px,4.8vw,24px);font-variant-numeric:tabular-nums}
.overview-leader-entry .scorer-place{width:27px;height:27px}
@media(max-width:365px){.overview-leader-entry{grid-template-columns:24px 40px minmax(0,1fr) minmax(18px,max-content);gap:7px}.overview-leader-entry .scorer-place{width:24px;height:24px}}
@media(max-width:365px){.leader-section{padding:11px}.leader-entry{grid-template-columns:20px 44px minmax(0,1fr) minmax(22px,max-content);gap:7px}.leader-rank{font-size:13px}.player-info strong{font-size:12px}.player-info small{font-size:11px}}
`;
const V19_RESPONSIVE_LEADERS = `
/* Two statistics boards side by side on wide panels; one column on phones. */
.leaders-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:18px;align-items:start;min-width:0;width:100%}
.leaders-grid>.leader-section{min-width:0;width:100%;margin:0;box-sizing:border-box}
@media(max-width:600px){.leaders-grid{grid-template-columns:minmax(0,1fr);gap:14px}}
`;
const V20_HEADING_STYLES = `
/* Full-screen tabs have their page title in the content dropdown. */
.full-view-content{display:block;width:100%;min-width:0;margin:0 0 24px}
.full-view-content .tiles{width:100%;grid-template-columns:repeat(2,minmax(0,1fr))}
.full-view-content .match,.full-view-content .tablewrap,.full-view-content .news-card{min-width:0;max-width:100%}
@media(max-width:720px){.full-view-content .tiles{grid-template-columns:minmax(0,1fr)}}

/* Strong, accessible section hierarchy in Home Assistant light/dark themes. */
:host{--fn-title-accent:#b52d40;--fn-title-surface:color-mix(in srgb,var(--fn-text) 5%,var(--fn-card))}
.blockhead{min-width:0;display:flex;align-items:center;gap:10px;padding:11px 13px;
  margin-bottom:16px;border-radius:12px;border-left:4px solid var(--fn-title-accent);
  border-bottom:1px solid var(--fn-border);background:var(--fn-title-surface)}
.blockhead h3{color:var(--fn-text);font-size:clamp(17px,2vw,21px);font-weight:850;
  letter-spacing:-.25px;line-height:1.35;overflow-wrap:break-word;min-width:0}
.blockhead button{color:#fff!important;background:#9f263b;border:1px solid #9f263b;
  border-radius:9px;padding:7px 10px;font-size:12px;font-weight:800;white-space:nowrap}
.blockhead button:hover,.blockhead button:focus-visible{background:#822033;border-color:#822033;color:#fff!important}
.leader-section h4,.detail-section h3{font-weight:850;color:var(--fn-text);
  border-left:4px solid var(--fn-title-accent);background:var(--fn-title-surface);
  padding:10px 12px;border-radius:8px;line-height:1.35}
.leader-section h4{font-size:clamp(17px,2vw,21px)}
.modal-head h3{font-weight:850;color:var(--fn-text)}
.tablewrap thead th{color:var(--fn-text);font-weight:800;background:var(--fn-title-surface)}
@media(max-width:600px){.blockhead{padding:10px;gap:8px}.blockhead h3{font-size:16px}
 .blockhead button{padding:7px 8px;font-size:11px}}
`;
const V18_BADGE_STYLES = `
/* League leaderboards: ESPN club crests and podium accents, not player headshots. */
.club-leader-logo{width:54px;height:54px;min-width:54px;display:grid;place-items:center;
 position:relative;overflow:hidden;box-sizing:border-box;border-radius:15px;padding:6px;
 background:linear-gradient(145deg,#fff,#e6ecf7);border:2px solid #cbd2e2;
 box-shadow:0 4px 12px rgba(0,0,0,.13)}
.club-leader-logo img{display:block;width:100%;height:100%;object-fit:contain;max-width:100%;max-height:100%}
.club-leader-logo .club-logo-fallback{display:none;width:100%;height:100%;place-items:center;color:#64748b}
.club-leader-logo .club-logo-fallback svg{width:80%;height:80%;display:block}
.club-leader-logo.is-missing-logo .club-logo-fallback{display:grid}
.club-leader-logo.gold{border-color:#e8ba41;box-shadow:0 0 0 2px rgba(255,212,92,.11),0 5px 16px rgba(232,172,44,.22)}
.club-leader-logo.silver{border-color:#b9c7d9;box-shadow:0 0 0 2px rgba(214,230,245,.08),0 5px 16px rgba(179,195,222,.15)}
.club-leader-logo.bronze{border-color:#d3986d;box-shadow:0 0 0 2px rgba(234,171,126,.08),0 5px 16px rgba(209,139,81,.16)}
.leader-entry.podium-first,.overview-leader-entry.podium-first{background:linear-gradient(90deg,rgba(238,187,66,.13),transparent 85%);box-shadow:inset 3px 0 #edc04f}
.leader-entry.podium-second,.overview-leader-entry.podium-second{background:linear-gradient(90deg,rgba(193,207,231,.10),transparent 85%);box-shadow:inset 3px 0 #c7d0de}
.leader-entry.podium-third,.overview-leader-entry.podium-third{background:linear-gradient(90deg,rgba(215,147,101,.12),transparent 85%);box-shadow:inset 3px 0 #d59b72}
.leader-entry.podium-first,.leader-entry.podium-second,.leader-entry.podium-third{padding-left:7px;padding-right:7px;border-radius:10px}
.leader-entry.podium-first .leader-rank,.leader-entry.podium-first .scorer-place{color:#f8d16a}
.leader-entry.podium-second .leader-rank,.leader-entry.podium-second .scorer-place{color:#e6eefa}
.leader-entry.podium-third .leader-rank,.leader-entry.podium-third .scorer-place{color:#f1bb92}
.overview-leader-entry .club-leader-logo{width:48px;height:48px;min-width:48px}
@media(max-width:365px){.leader-entry .club-leader-logo{width:42px;height:42px;min-width:42px;padding:4px}
 .overview-leader-entry .club-leader-logo{width:40px;height:40px;min-width:40px}}
`;
const FN_V27_LAYOUT_POLISH = `
/* Consistent card metrics: only CSS; no new fonts, JavaScript dependencies or fetches. */
.app .overview-previews{align-items:stretch;gap:clamp(10px,1.2vw,18px)}
.app .overview-previews .block{padding:clamp(13px,1.4vw,20px);min-width:0;min-height:0}
.app .overview-previews .blockhead{min-width:0;gap:clamp(7px,1vw,13px);margin-bottom:clamp(10px,1vw,15px)}
.app .overview-previews .blockhead h3{min-width:0;overflow-wrap:break-word;word-break:normal}
.app .overview-previews .blockhead button{flex:0 0 auto;align-self:center}
/* Fixture and last-result cards stay vertically centred alongside taller tables. */
.app .overview-previews .overview-match-card{display:flex;flex-direction:column}
.app .overview-match-card .preview-fixture{flex:1 1 auto;min-height:clamp(142px,15vw,230px);
 width:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(58px,max-content) minmax(0,1fr);
 justify-content:center;align-content:center;align-items:center;gap:clamp(6px,1.2vw,18px)}
.app .overview-match-card .preview-team{width:100%;min-width:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:clamp(5px,.7vw,10px)}
.app .overview-match-card .preview-team img{display:block;width:clamp(46px,6vw,88px);height:clamp(46px,6vw,88px);
 flex:0 0 auto;max-width:100%;object-fit:contain;object-position:center}
.app .overview-match-card .preview-team span{display:block;text-align:center;font-size:clamp(12px,1.2vw,18px);
 line-height:1.3;min-width:0;width:100%;overflow-wrap:break-word;word-break:normal;text-wrap:balance}
.app .overview-match-card .preview-center{min-width:0;justify-content:center;align-self:center;gap:clamp(4px,.5vw,8px)}
.app .overview-match-card .preview-score{font-size:clamp(22px,2.5vw,39px);font-variant-numeric:tabular-nums;line-height:1.12}
.app .overview-match-card .preview-date{font-size:clamp(10px,.9vw,12px);line-height:1.35}
/* Overview player rows reuse exact same rank / crest / name / metric markup as Players. */
.app .scorer-podium{display:grid;grid-template-columns:minmax(0,1fr);gap:0;min-width:0}
.app .overview-leader-entry{box-sizing:border-box;display:grid;
 grid-template-columns:24px 54px minmax(0,1fr) minmax(30px,max-content);
 align-items:center;gap:clamp(6px,.9vw,12px);padding:clamp(8px,1vw,12px) 8px;
 margin:0;min-width:0;max-width:100%;border-bottom:1px solid var(--fn-border)}
.app .overview-leader-entry:last-child{border-bottom:0}
.app .overview-leader-entry .scorer-place{width:auto;min-width:0;height:auto;text-align:center;
 background:none;border-radius:0;line-height:1.35;box-shadow:none;font-size:clamp(12px,1vw,16px);font-weight:850}
.app .overview-leader-entry .club-leader-logo{width:clamp(38px,4vw,54px);height:clamp(38px,4vw,54px);
 min-width:0;max-width:100%;justify-self:center;place-items:center;padding:5px}
.app .overview-leader-entry .player-info{display:block;min-width:0;overflow-wrap:break-word;word-break:normal}
.app .overview-leader-entry .player-info strong{font-size:clamp(12px,1.1vw,16px);line-height:1.3}
.app .overview-leader-entry .player-info small{font-size:clamp(10px,.85vw,13px);line-height:1.3}
.app .overview-leader-entry .value{justify-self:end;white-space:nowrap;text-align:right;min-width:0;
 font-size:clamp(16px,1.5vw,24px);line-height:1.25;color:var(--fn-text);font-variant-numeric:tabular-nums}
/* ESPN UCL artwork is dark navy. Never place it on a navy shield.
   Restoring a light shield also keeps the original colours and detail. */
.app .league-mark,.app .league-mark[data-league-code="uefa.champions"]{
 display:grid;place-items:center;background:linear-gradient(145deg,#fff 0%,#edf2fc 100%);
 border:2px solid rgba(255,255,255,.96);box-shadow:0 0 0 4px rgba(255,255,255,.09),0 9px 24px rgba(0,0,0,.25);
 box-sizing:border-box;isolation:isolate;overflow:hidden;min-width:0}
/* The ESPN -dark variant has light artwork: keep it on navy instead of white. */
.app .league-mark.is-light-art{background:linear-gradient(145deg,#102658,#020c2e);border-color:#c6d9ff}
/* Undo the old absolute-positioned emblem: it shifted the crest within its box. */
.app .league-mark>img,.app .league-mark[data-league-code="uefa.champions"]>img{
 position:static;inset:auto;top:auto;left:auto;right:auto;bottom:auto;
 margin:auto;display:block;width:100%;height:100%;min-width:0;min-height:0;
 max-width:100%;max-height:100%;object-fit:contain;object-position:center;
 image-rendering:auto;filter:drop-shadow(0 1px 2px rgba(7,17,40,.13));border:0;border-radius:0}
.app .league-mark .league-fallback{grid-area:1/1}
.app .league-mark>img{grid-area:1/1}
.app .league-mark[data-league-code="uefa.champions"] .league-fallback{color:#172554}
.app .league-mark[data-league-code="uefa.champions"].is-light-art .league-fallback{color:#dce9ff}
/* Narrow / split-screen support: no letter-by-letter breaking, no overflow. */
@media(max-width:720px){
 .app .overview-match-card .preview-fixture{min-height:140px;gap:clamp(5px,2vw,12px)}
 .app .overview-match-card .preview-team img{width:clamp(40px,14vw,66px);height:clamp(40px,14vw,66px)}
 .app .overview-match-card .preview-team span{font-size:clamp(12px,3.6vw,15px)}
 .app .overview-match-card .preview-score{font-size:clamp(21px,6vw,30px)}
 .app .overview-leader-entry{grid-template-columns:22px 44px minmax(0,1fr) minmax(26px,max-content);gap:7px}
 .app .overview-leader-entry .club-leader-logo{width:44px;height:44px}
}
@media(max-width:350px){
 .app .overview-match-card .preview-fixture{grid-template-columns:minmax(0,1fr) minmax(48px,max-content) minmax(0,1fr);gap:4px}
 .app .overview-match-card .preview-team img{width:40px;height:40px}
 .app .overview-match-card .preview-score{font-size:20px}
 .app .overview-leader-entry{grid-template-columns:18px 36px minmax(0,1fr) minmax(24px,max-content);gap:5px;padding:8px 4px}
 .app .overview-leader-entry .club-leader-logo{width:36px;height:36px;padding:3px}
 .app .overview-leader-entry .player-info strong{font-size:12px}
 .app .overview-leader-entry .player-info small{font-size:10px}
}
`;
const FN_V29_LAYOUT_POLISH = `
/* v2026.11.13.9: compact top-right theme picker, independent of the league
   banner. No network or extra rendering lifecycle. */
.app .ha-toolbar{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);
  align-items:center;gap:clamp(6px,1vw,16px);width:100%;box-sizing:border-box}
.app .toolbar-brand,.app .toolbar-actions{display:flex;align-items:center;min-width:0;gap:clamp(5px,.8vw,12px)}
.app .toolbar-brand{justify-content:flex-start;overflow:hidden}
.app .toolbar-brand strong{margin:0;min-width:0;max-width:100%;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap;flex:0 1 auto;color:#fff}
.app .toolbar-actions{justify-content:flex-end;justify-self:end;max-width:100%}
.app .ha-toolbar .refresh-icon{margin:0;flex:0 0 42px}
.app .toolbar-theme-select{box-sizing:border-box;display:block;min-height:39px;height:39px;
  width:clamp(76px,7vw,106px);max-width:100%;min-width:0;
  padding:7px 7px;font-size:clamp(11px,.8vw,13px);font-weight:800;
  border-radius:10px;border:1px solid var(--skin-border);background:#111a35;color:#fff;
  color-scheme:dark;cursor:pointer}
.app .toolbar-theme-select option{background:#121a31;color:#fff}
.app .toolbar-theme-select:focus-visible{outline:2px solid var(--skin-highlight);outline-offset:2px}
.app .ha-toolbar .stadium-top-kicker{justify-self:center;white-space:nowrap}
/* Author display rules otherwise override the browser's [hidden] default;
   failed ESPN logos must not paint a broken-image icon above the SVG fallback. */
.app .league-mark img[hidden],.app .club-leader-logo img[hidden]{display:none!important}
/* Both content filters expand across the masthead; theme is no longer here. */
.app .stadium-hero-bottom{display:block;min-width:0;width:100%}
.app .stadium-hero-bottom .view-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;margin:0;gap:clamp(7px,1.2vw,16px)}
.app .stadium-hero-bottom .select-group{min-width:0;flex:initial;max-width:100%}
/* A full-width, six-fixture preview uses a container, not viewport, breakpoint.
   On narrow HA sidebar panels it becomes one column without empty space. */
.app .overview-previews .overview-fixtures-card{grid-column:1/-1;container-type:inline-size;min-width:0}
.app .overview-fixtures-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
  column-gap:clamp(16px,2vw,36px);row-gap:0;min-width:0;width:100%}
.app .overview-fixtures-list .preview-mini-game{min-width:0;min-height:72px;
  grid-template-columns:minmax(0,1fr) minmax(19px,max-content) minmax(0,1fr);
  padding:12px 0;gap:clamp(6px,1vw,12px)}
.app .overview-fixtures-list .preview-mini-game:nth-last-child(-n+2){border-bottom:0}
.app .overview-fixtures-list .preview-match-club{min-width:0;overflow-wrap:break-word;word-break:normal;gap:8px}
.app .overview-fixtures-list .preview-match-club span{min-width:0;overflow-wrap:break-word;word-break:normal}
.app .overview-fixtures-list .preview-mini-game img{flex:0 0 clamp(23px,2.2vw,34px);
  width:clamp(23px,2.2vw,34px);height:clamp(23px,2.2vw,34px);object-fit:contain}
.app .overview-fixtures-list .preview-mini-game small{margin-top:-2px}
@container (max-width:640px){
  .app .overview-fixtures-list{grid-template-columns:minmax(0,1fr)}
  .app .overview-fixtures-list .preview-mini-game:nth-last-child(2){border-bottom:1px solid var(--arena-line,var(--fn-border))}
  .app .overview-fixtures-list .preview-mini-game:last-child{border-bottom:0}
}
@media(max-width:950px){
  .app .ha-toolbar{grid-template-columns:minmax(0,1fr) auto}
  .app .ha-toolbar .stadium-top-kicker{display:none}
}
@media(max-width:550px){
  .app .ha-toolbar{padding:8px 9px;gap:5px}
  .app .toolbar-brand{gap:6px}
  .app .toolbar-brand strong{font-size:12px;letter-spacing:0}
  .app .toolbar-actions{gap:5px}
  .app .toolbar-theme-select{width:80px;height:38px;min-height:38px;font-size:11px;padding:5px 3px}
  .app .ha-toolbar .menu-button,.app .ha-toolbar .refresh-icon{min-width:38px;min-height:38px;padding:4px}
  .app .ha-toolbar .refresh-icon{flex-basis:38px}
  .app .league-masthead{min-height:0}
}
@media(max-width:370px){
  .app .toolbar-brand .toolbar-logo{display:none}
  .app .toolbar-brand strong{font-size:11px}
  .app .toolbar-theme-select{width:73px}
}
@media(max-width:340px){
  .app .stadium-hero-bottom .view-controls{grid-template-columns:1fr}
}
`;
const FN_V31_FIXTURE_POSTER = `
/* v2026.11.13.11: fixture posters match the large featured preview:
   crest above the club name on BOTH sides; VS and time in the middle.
   The outer two-column grid still uses the card's container width. */
.app .overview-fixtures-list .preview-mini-game{
  display:flex;flex-direction:column;align-items:stretch;justify-content:center;
  min-width:0;min-height:clamp(146px,12vw,178px);padding:16px 0;
  gap:0;box-sizing:border-box;
}
.app .overview-fixtures-list .preview-mini-matchup{
  display:grid;grid-template-columns:minmax(0,1fr) minmax(65px,max-content) minmax(0,1fr);
  gap:clamp(4px,1.2vw,18px);align-items:stretch;
  width:100%;max-width:620px;min-width:0;margin-inline:auto;
}
.app .overview-fixtures-list .preview-mini-matchup .preview-match-club{
  display:flex;flex-direction:column;align-items:center;justify-content:flex-start;
  justify-self:stretch;gap:8px;min-width:0;max-width:100%;
  text-align:center;line-height:1.3;overflow-wrap:normal;word-break:normal;
}
.app .overview-fixtures-list .preview-mini-matchup .preview-match-club--home,
.app .overview-fixtures-list .preview-mini-matchup .preview-match-club--away{
  flex-direction:column;align-items:center;justify-content:flex-start;
  justify-self:stretch;text-align:center;
}
.app .overview-fixtures-list .preview-mini-matchup .preview-match-club img,
.app .overview-fixtures-list .preview-mini-crest-fallback{
  display:block;flex:none;width:clamp(48px,5.3vw,76px);
  height:clamp(48px,5.3vw,76px);max-width:100%;object-fit:contain;
}
.app .overview-fixtures-list .preview-mini-crest-fallback{
  display:grid;place-items:center;font-size:clamp(25px,3vw,37px);
  border-radius:50%;color:var(--arena-muted,var(--fn-muted));
  background:rgba(255,255,255,.045);border:1px solid var(--arena-line,var(--fn-border));
  box-sizing:border-box;
}
.app .overview-fixtures-list .preview-mini-matchup .preview-mini-club-name{
  display:block;width:100%;max-width:100%;min-width:0;
  color:var(--fn-text);font-size:clamp(12px,1vw,15px);font-weight:850;
  text-align:center;line-height:1.3;overflow-wrap:break-word;word-break:normal;
  white-space:normal;
}
.app .overview-fixtures-list .preview-mini-center{
  display:flex;flex-direction:column;align-items:center;justify-content:center;
  align-self:stretch;justify-self:center;gap:9px;
  min-width:65px;max-width:100%;padding:0 0 13px;box-sizing:border-box;text-align:center;
}
.app .overview-fixtures-list .preview-mini-center .preview-vs{
  display:block;align-self:center;justify-self:center;
  color:var(--fn-gold);font-size:clamp(15px,1.1vw,18px);
  line-height:1.3;font-weight:900;white-space:nowrap;
}
.app .overview-fixtures-list .preview-mini-center .preview-mini-kickoff{
  display:block;align-self:center;margin:0;padding:0;grid-column:auto;
  color:var(--fn-muted);font-size:clamp(10px,.84vw,12px);
  line-height:1.35;font-weight:500;white-space:nowrap;text-align:center;
  font-variant-numeric:tabular-nums;
}
@container (max-width:360px){
  .app .overview-fixtures-list .preview-mini-matchup{
    grid-template-columns:minmax(0,1fr) minmax(60px,max-content) minmax(0,1fr);
    column-gap:4px;
  }
  .app .overview-fixtures-list .preview-mini-center{min-width:60px;gap:7px}
  .app .overview-fixtures-list .preview-mini-matchup .preview-match-club{gap:6px}
  .app .overview-fixtures-list .preview-mini-matchup .preview-match-club img,
  .app .overview-fixtures-list .preview-mini-crest-fallback{width:46px;height:46px}
}
`;
const FN_V32_TOAST_COMPACT = `
/* v2026.11.13.12: native shadow-DOM toasts. No browser notifications. */
.app .fn-toast-stage{
  position:fixed;top:78px;right:clamp(18px,2.6vw,42px);left:auto;transform:none;
  width:min(415px,calc(100vw - 30px));max-height:min(65dvh,510px);
  z-index:500;display:flex;flex-direction:column;gap:10px;
  overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;
  pointer-events:none;scrollbar-width:thin;
}
.app .fn-toast-stage:empty{display:none}
.app .fn-toast{
  --toast-accent:#b977ff;position:relative;isolation:isolate;
  display:grid;grid-template-columns:38px minmax(0,1fr) 30px;align-items:start;gap:12px;
  min-width:0;padding:15px 13px 16px 14px;
  border:1px solid color-mix(in srgb,var(--toast-accent) 76%,#fff 10%);
  border-radius:16px;background:linear-gradient(122deg,rgba(24,32,62,.98),rgba(9,15,37,.98));
  color:#fff;box-shadow:0 8px 32px #000c,0 0 23px color-mix(in srgb,var(--toast-accent) 23%,transparent),inset 0 1px 0 #ffffff24;
  backdrop-filter:blur(14px);pointer-events:auto;
}
.app .fn-toast--error{--toast-accent:#ff6979}
.app .fn-toast--warning,.app .fn-toast--cache{--toast-accent:#ffc46b}
.app .fn-toast--success{--toast-accent:#49e7ac}
.app .fn-toast--info{--toast-accent:#8cbcff}
.app .fn-toast-symbol{width:38px;height:38px;display:grid;place-items:center;
  border:1px solid color-mix(in srgb,var(--toast-accent) 55%,transparent);
  border-radius:12px;color:var(--toast-accent);font-size:20px;font-weight:900;
  background:color-mix(in srgb,var(--toast-accent) 15%,transparent)}
.app .fn-toast-copy{min-width:0;overflow-wrap:anywhere;line-height:1.4}
.app .fn-toast-copy strong{display:block;color:#fff;font-size:14px;font-weight:850;line-height:1.35;margin:0 0 4px}
.app .fn-toast-copy p{margin:0;color:#e0eaff;font-size:12px;line-height:1.5;overflow-wrap:anywhere}
.app .fn-toast-close{width:30px;height:30px;display:grid;place-items:center;
  border:1px solid #ffffff39;border-radius:9px;background:#ffffff10;color:#f5f7ff;
  font-size:23px;line-height:1;padding:0;cursor:pointer}
.app .fn-toast-close:hover,.app .fn-toast-close:focus-visible{background:#ffffff30;border-color:#fff}
.app .fn-toast-action{display:inline-flex;margin-top:9px;padding:6px 10px;
  border:1px solid color-mix(in srgb,var(--toast-accent) 62%,transparent);
  border-radius:8px;background:#ffffff10;color:#fff;font-size:12px;font-weight:750}
.app .fn-toast-track{position:absolute;left:12px;right:12px;bottom:5px;height:3px;
  border-radius:3px;overflow:hidden;background:#ffffff1f}
.app .fn-toast-track span{display:block;width:100%;height:100%;background:var(--toast-accent);
  transform-origin:left center;animation:fn-toast-countdown 20000ms linear both}
@keyframes fn-toast-enter{from{opacity:0;transform:translateY(-9px)}to{opacity:1;transform:translateY(0)}}
@keyframes fn-toast-countdown{from{transform:scaleX(1)}to{transform:scaleX(0)}}
/* Compact vertical rhythm, while retaining safe content-to-border spacing. */
.app .shell{padding-top:clamp(12px,1.25vw,19px);padding-bottom:42px}
.app .league-masthead{
  min-height:clamp(228px,19vw,260px);gap:clamp(14px,1.6vw,22px);
  padding:clamp(17px,1.8vw,27px);margin-bottom:clamp(13px,1.4vw,19px)}
.app .block{padding:clamp(14px,1.35vw,20px);margin-bottom:clamp(12px,1.3vw,18px)}
.app .overview-previews{gap:clamp(10px,1.1vw,15px)}
.app .overview-previews .block{padding:clamp(14px,1.25vw,18px)}
.app .overview-previews .blockhead{margin-bottom:clamp(9px,1vw,14px)}
.app .overview-match-card .preview-fixture{min-height:clamp(130px,12.1vw,184px)}
.app .overview-leader-entry{padding-block:clamp(7px,.8vw,10px)}
.app .preview-mini-table td{padding-block:9px}
.app .overview-fixtures-list .preview-mini-game{min-height:clamp(130px,10.5vw,158px);padding:12px 0}
.app .overview-fixtures-list .preview-mini-matchup .preview-match-club img,
.app .overview-fixtures-list .preview-mini-crest-fallback{width:clamp(45px,4.7vw,68px);height:clamp(45px,4.7vw,68px)}
.app .match{min-height:216px;padding:clamp(14px,1.45vw,21px)}
.app .matchhead{margin-bottom:12px}
.app .matchfoot{margin-top:10px}
.app .leader-section{padding:clamp(13px,1.3vw,18px)}
.app .leader-entry{padding-block:10px}
.app .news-card{padding:clamp(13px,1.3vw,18px)}
@media(max-width:800px){
 .app .fn-toast-stage{right:auto;left:50%;transform:translateX(-50%);top:68px;width:min(460px,calc(100vw - 22px));gap:8px}
 .app .shell{padding:12px 13px 36px}
 .app .league-masthead{min-height:235px;padding:17px;gap:14px}
}
@media(max-width:550px){
 .app .fn-toast-stage{top:63px;width:calc(100vw - 20px);max-height:53dvh}
 .app .fn-toast{grid-template-columns:32px minmax(0,1fr) 30px;gap:9px;padding:11px 9px 15px}
 .app .fn-toast-symbol{width:32px;height:32px;font-size:16px;border-radius:9px}
 .app .fn-toast-copy strong{font-size:13px}
 .app .fn-toast-copy p{font-size:12px}
 .app .league-masthead{min-height:0;padding:17px 13px 15px;gap:17px}
 .app .block,.app .overview-previews .block{padding:14px}
 .app .match{min-height:205px;padding:14px}
 .app .overview-match-card .preview-fixture{min-height:135px}
 .app .overview-fixtures-list .preview-mini-game{min-height:132px;padding:12px 0}
}
@media(max-width:340px){
 .app .league-masthead{min-height:0}
 .app .fn-toast-stage{top:62px}
}
@media(prefers-reduced-motion:reduce){
 .app .fn-toast{animation:none}
 /* Countdown is informational; the real expiry uses a JavaScript timeout. */
 .app .fn-toast-track span{animation:none}
}
`;
/* v2026.11.15.2 - interaction-safe, touch-friendly preserved scroll regions. */
const FN_V33_INTERACTION_STYLES = `
.app .fn-page-view,.app .fn-dialog-host {min-width:0;max-width:100%}
.app .tablewrap {max-width:100%;overflow-x:auto;overflow-y:hidden;
  overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;
  touch-action:pan-x pan-y;scrollbar-width:thin}
.app .modal-scroll {min-height:0;overflow-y:auto;overscroll-behavior-y:contain;
  -webkit-overflow-scrolling:touch;touch-action:pan-y;scrollbar-gutter:stable}
.app .stadium-rail-nav {overscroll-behavior-y:contain;-webkit-overflow-scrolling:touch}
.app select,.app button,.app input {touch-action:manipulation}
@media (pointer:coarse) {
  .app select,.app button {min-height:40px}
  .app .tablewrap {scrollbar-width:thin}
}
`;

/* Global in-panel Live alerts for every Football News view. */
const FN_LIVE_POPUP_STYLES = `
.app .fn-live-popup {
  --live-color:#c58bff;position:relative;flex:0 0 auto;min-width:0;
  overflow:hidden;isolation:isolate;padding:13px 14px 12px;
  border:1px solid color-mix(in srgb,var(--live-color) 74%,#fff 10%);
  border-radius:18px;color:#f6f6ff;
  background:radial-gradient(ellipse at 85% 2%,color-mix(in srgb,var(--live-color) 19%,transparent),transparent 64%),linear-gradient(140deg,#182147,#080f27 78%);
  box-shadow:0 15px 42px #000b,0 0 24px color-mix(in srgb,var(--live-color) 23%,transparent),inset 0 1px 0 #ffffff24;
  backdrop-filter:blur(18px);pointer-events:auto;
  animation:fn-live-appear .36s cubic-bezier(.2,.8,.2,1) both;
}
.app .fn-live-popup--goal{--live-color:#63f3b2}
.app .fn-live-popup--yellow{--live-color:#fbd353}
.app .fn-live-popup--red{--live-color:#ff6879}
.app .fn-live-popup::before{content:'';position:absolute;inset:0 0 auto;height:3px;
  background:linear-gradient(90deg,var(--live-color),#ffffff88,transparent)}
.app .fn-live-head{display:flex;align-items:center;gap:8px;min-height:27px}
.app .fn-live-pill{color:var(--live-color);font-size:10px;font-weight:900;letter-spacing:1.2px;
  display:inline-flex;align-items:center;gap:7px;min-width:0}
.app .fn-live-pill i{width:7px;height:7px;flex:0 0 7px;border-radius:50%;background:var(--live-color);
  box-shadow:0 0 0 4px color-mix(in srgb,var(--live-color) 18%,transparent),0 0 12px var(--live-color)}
.app .fn-live-minute{font-size:13px;color:#e7ebff;font-weight:850;margin-left:auto}
.app .fn-live-close{width:27px;height:27px;flex:0 0 27px;min-height:27px;margin-left:auto;
  display:grid;place-items:center;border-radius:9px;border:1px solid #ffffff36;
  color:#f6f7ff;background:#ffffff10;font-size:21px;line-height:1;padding:0}
.app .fn-live-minute+.fn-live-close{margin-left:0}
.app .fn-live-close:hover{border-color:#fff;background:#ffffff2b}
.app .fn-live-match{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);
  gap:9px;align-items:center;margin:9px 0 12px}
.app .fn-live-club{display:flex;flex-direction:column;align-items:center;gap:5px;
  min-width:0;text-align:center;color:#f3f3ff;font-size:12px;font-weight:800;line-height:1.2}
.app .fn-live-club img{width:49px;height:49px;object-fit:contain;filter:drop-shadow(0 5px 10px #0008)}
.app .fn-live-club>span:last-child{overflow:hidden;text-overflow:ellipsis;max-width:100%;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-clamp:2}
.app .fn-live-crest-fallback{width:49px;height:49px;border-radius:13px;background:#ffffff17;
  display:grid;place-items:center;font-size:22px;color:#e1e5ff}
.app .fn-live-score{text-align:center;min-width:86px;line-height:1.13}
.app .fn-live-score b{display:block;font-size:clamp(25px,3vw,33px);white-space:nowrap;
  font-weight:950;color:#fff;font-variant-numeric:tabular-nums;letter-spacing:-1.1px}
.app .fn-live-score b span{color:var(--live-color)}
.app .fn-live-score small{font-size:9px;letter-spacing:1.6px;color:#b5c3e7;font-weight:850}
.app .fn-live-player{display:flex;align-items:center;gap:12px;padding:12px;
  background:color-mix(in srgb,var(--live-color) 9%,#0d1836);
  border:1px solid color-mix(in srgb,var(--live-color) 28%,transparent);border-radius:12px}
.app .fn-live-event-icon{font-size:27px;line-height:1;flex:0 0 32px;text-align:center}
.app .fn-live-player>div{min-width:0;overflow-wrap:anywhere}
.app .fn-live-player strong{display:block;font-weight:900;font-size:16px;color:#fff;line-height:1.3}
.app .fn-live-player small{display:block;margin-top:2px;font-size:11px;color:#cbd5ed;font-weight:650}
.app .fn-live-foot{display:flex;align-items:center;justify-content:space-between;
  gap:8px;margin-top:9px;color:#a9b6d5;font-weight:700;font-size:10px}
.app .fn-live-foot>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.app .fn-live-foot button{border:0;background:transparent;color:var(--live-color);
  font-size:11px;font-weight:850;padding:5px 0;white-space:nowrap}
.app .fn-live-foot button:hover{text-decoration:underline}
@keyframes fn-live-appear{from{opacity:0;transform:translateY(-15px) scale(.96)}
  to{opacity:1;transform:translateY(0) scale(1)}}
@media(max-width:550px){
  .app .fn-live-popup{padding:10px 11px;border-radius:15px}
  .app .fn-live-match{margin:7px 0;gap:5px}
  .app .fn-live-club img,.app .fn-live-crest-fallback{width:39px;height:39px}
  .app .fn-live-club{font-size:11px}
  .app .fn-live-score{min-width:73px}
  .app .fn-live-score b{font-size:26px}
  .app .fn-live-player{padding:9px}
  .app .fn-live-player strong{font-size:14px}
}
@media(prefers-reduced-motion:reduce){.app .fn-live-popup{animation:none}}
`;




const FN_DIAGNOSTIC_STYLES = `
.fn-ha-diagnostic{margin:6px 0 16px;padding:14px 17px;background:var(--fn-card);border:1px solid var(--fn-border);border-radius:12px;color:var(--fn-text);font-size:13px}
.fn-ha-diagnostic button{margin-left:10px;border:1px solid var(--skin-primary);border-radius:8px;color:var(--fn-text);background:transparent;padding:6px 10px;cursor:pointer}
.fn-ha-status{font:11px/1.6 monospace;opacity:.75;overflow-wrap:anywhere}
`;


// Favourite Overview: five independent clubs, each with its next fixture and
// latest ten genuine final results. Compact enough for the HA mobile panel.
const FN_FAVOURITE_OVERVIEW_STYLES = `
.favourite-next-list,.favourite-form-list{display:flex;flex-direction:column;gap:0;min-width:0}
.favourite-next-item,.favourite-form-item{padding:13px 0;border-bottom:1px solid var(--arena-line,rgba(183,201,255,.18));min-width:0}
.favourite-next-item:last-child,.favourite-form-item:last-child{border-bottom:0}
.favourite-next-club,.favourite-form-head{display:flex;align-items:center;gap:9px;min-width:0}
.favourite-next-club img,.favourite-form-head img{width:33px;height:33px;object-fit:contain;flex:0 0 33px}
.fav-crest-placeholder{display:grid;place-items:center;width:33px;height:33px;flex:0 0 33px;background:#252d46;border-radius:50%}
.favourite-next-club strong,.favourite-form-head strong{color:#fff;min-width:0;overflow-wrap:anywhere;font-size:14px}
.favourite-form-head{flex-wrap:wrap;margin-bottom:9px}
.favourite-form-head small{font-size:11px;color:#b6c3dc;margin-left:auto;text-align:right;max-width:55%}
.favourite-next-match{margin:8px 0 0 42px;padding:10px 12px;display:flex;gap:7px;align-items:center;justify-content:space-between;
  width:calc(100% - 42px);min-width:0;text-align:left;border:1px solid var(--arena-line,rgba(183,201,255,.18));
  background:rgba(255,255,255,.035);color:#eef3ff;border-radius:11px;cursor:pointer}
.favourite-next-match span{font-size:13px;min-width:0;overflow-wrap:anywhere}
.favourite-next-match b{color:var(--skin-highlight,#ffcf6e);font-weight:900}
.favourite-next-match small{flex:0 0 auto;color:#afbdd8;font-size:11px}
.favourite-no-game{display:block;margin:7px 0 0 42px;font-size:12px;color:#aebbd6}
.app .favourite-next-posters{gap:12px}
.app .favourite-next-fixture{display:block;width:100%;box-sizing:border-box;
 padding:12px 10px;border:1px solid rgba(180,155,243,.35);border-radius:16px;
 background:linear-gradient(115deg,rgba(95,85,168,.09),rgba(14,23,51,.48));
 color:#fff;cursor:pointer;font:inherit;min-width:0;text-align:inherit}
.app .favourite-next-fixture:hover,.app .favourite-next-fixture:focus-visible{
 border-color:#c08aff;background:rgba(137,91,210,.14);outline:2px solid transparent}
.app .overview-match-card .favourite-next-fixture .preview-fixture{
 width:100%;min-height:148px;grid-template-columns:minmax(0,1fr) minmax(45px,max-content) minmax(0,1fr)}
.app .overview-match-card .favourite-next-fixture .preview-team img{
 width:clamp(52px,6vw,86px);height:clamp(52px,6vw,86px)}
.app .favourite-next-missing{margin:4px 2px;color:var(--fn-muted,#adb9d2);font-size:12px;line-height:1.5}
.app .preview-crest-placeholder{font-size:38px;line-height:1.4}
@media(max-width:560px){
 .app .favourite-next-fixture{padding:12px 6px}
 .app .overview-match-card .favourite-next-fixture .preview-fixture{min-height:155px;gap:5px}
 .app .overview-match-card .favourite-next-fixture .preview-team img{width:56px;height:56px}
 .app .overview-match-card .favourite-next-fixture .preview-team span{font-size:clamp(12px,3.5vw,16px)}
 .app .overview-match-card .favourite-next-fixture .preview-center{min-width:45px}
}

.favourite-form-item .form-row{margin-left:42px;gap:5px;flex-wrap:wrap}
.favourite-form-item .form-token{width:29px;height:29px;font-size:12px}
.favourite-form-empty{margin:3px 0 0 42px;color:#b1bdd6;font-size:12px}
@media(max-width:560px){.favourite-next-match{flex-wrap:wrap}.favourite-next-match small{width:100%}
 .favourite-form-head small{max-width:none;margin-left:42px;width:calc(100% - 42px);text-align:left}
 .favourite-form-item .form-row{margin-left:0;gap:3px}
 .favourite-form-item .form-token{width:26px;height:26px}}
`;

// Match detail v34: latest first, labelled match-sheet groups, clear position chips.
const FN_MATCH_DETAIL_V34_STYLES = `
.app .event-item:first-child .event-content{border-color:color-mix(in srgb,var(--skin-primary) 50%,var(--arena-line));background:linear-gradient(105deg,var(--skin-faint),var(--fn-bg))}
.app .lineup-team{padding:14px;background:rgba(7,14,34,.72)}
.app .lineup-team>h4{font-size:16px;padding:0 0 12px;border-bottom:1px solid var(--arena-line)}
.app .fn-lineup-group{margin:12px 0 18px;border-radius:13px;border:1px solid var(--arena-line);overflow:hidden}
.app .fn-lineup-group-title{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;font-size:13px;background:rgba(255,255,255,.04);gap:8px}
.app .fn-lineup-group-title strong{color:#fff;font-weight:900}
.app .fn-lineup-group-title>span{border-radius:8px;background:rgba(255,255,255,.12);padding:2px 9px;font-weight:850;font-variant-numeric:tabular-nums}
.app .fn-lineup-starting{border-color:rgba(74,222,128,.37)}
.app .fn-lineup-starting .fn-lineup-group-title{background:rgba(45,148,99,.16)}
.app .fn-lineup-bench{border-color:rgba(93,161,255,.37)}
.app .fn-lineup-bench .fn-lineup-group-title{background:rgba(46,95,169,.19)}
.app .fn-lineup-unlisted{border-color:rgba(173,183,205,.27)}
.app .fn-lineup-unlisted .fn-lineup-group-title{background:rgba(109,116,139,.13)}
.app .fn-lineup-players{display:flex;flex-direction:column;gap:0;padding:2px 10px}
.app .fn-lineup-player{display:grid;grid-template-columns:45px minmax(0,1fr);align-items:center;gap:10px;min-width:0;padding:9px 2px;border-bottom:1px solid var(--arena-line)}
.app .fn-lineup-player:last-child{border-bottom:0}
.app .fn-lineup-identity{min-width:0;display:flex;gap:3px;flex-direction:column}
.app .fn-lineup-identity strong{color:#f6f8ff;font-size:13px;line-height:1.35;overflow-wrap:anywhere}
.app .fn-lineup-identity small{font-size:11px;color:#a8b8d6}
.app .fn-position-badge{min-width:37px;max-width:max-content;display:inline-flex;justify-content:center;align-items:center;padding:5px 7px;line-height:1.15;border-radius:9px;border:1px solid rgba(255,255,255,.4);color:#fff;font-weight:950;font-size:12px;letter-spacing:.35px;background:#4c5574;text-align:center;white-space:nowrap}
.app .fn-role-goalkeeper{background:#7d5817;border-color:#f4bd4e;color:#fff2ca}
.app .fn-role-defence{background:#174e82;border-color:#5aaaf8;color:#dbf0ff}
.app .fn-role-midfield{background:#59368d;border-color:#b48cf3;color:#f3e9ff}
.app .fn-role-forward{background:#963c56;border-color:#f08aa0;color:#fff0f4}
.app .fn-lineup-note{color:#aebbd6;font-size:12px;line-height:1.55;margin:0;padding:11px 12px}
.app .fn-club-player-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:4px;color:#b7c6e0}
.app .fn-club-player-meta .fn-position-badge{min-width:32px;font-size:11px;padding:3px 6px}
@media(max-width:600px){
 .app .lineup-team{padding:11px}
 .app .fn-lineup-group{margin:10px 0 13px}
 .app .fn-position-badge{font-size:11px;min-width:34px}
}
`;


// Match detail v35: one three-column statistics comparison; readable two-column player rows.
const FN_MATCH_DETAIL_V35_STYLES = `
.app .fn-match-stat-block{min-width:0;max-width:100%;border:1px solid var(--arena-line);border-radius:14px;overflow:hidden;background:rgba(7,14,34,.72)}
.app .fn-match-stat-table{width:100%;table-layout:fixed;border-collapse:collapse;color:#f3f6ff;white-space:normal;font-variant-numeric:tabular-nums}
.app .fn-match-stat-table .fn-stat-label-col{width:40%}
.app .fn-match-stat-table thead{background:rgba(75,95,151,.19)}
.app .fn-match-stat-table th,.app .fn-match-stat-table td{padding:12px 9px;border-bottom:1px solid var(--arena-line);vertical-align:middle}
.app .fn-match-stat-table thead th{font-weight:800;text-align:center;overflow-wrap:break-word;line-height:1.4}
.app .fn-match-stat-table thead th:first-child{text-align:left}
.app .fn-match-stat-table tbody th{font-weight:600;color:#bac9e2;text-align:left;overflow-wrap:break-word}
.app .fn-match-stat-table tbody td{text-align:center;font-weight:850;font-size:15px;overflow-wrap:break-word;color:#f3f6ff}
.app .fn-match-stat-table tbody tr:last-child>*{border-bottom:0}
.app .fn-match-stat-table tbody tr:nth-child(even){background:rgba(255,255,255,.025)}
.app .fn-stat-team-head{display:flex;align-items:center;flex-direction:column;justify-content:center;gap:5px;min-width:0;width:100%;text-transform:none;letter-spacing:normal}
.app .fn-stat-team-crest{display:flex;align-items:center;justify-content:center;width:48px;height:48px;max-width:100%;flex:none;color:#9fb4e7}
.app .fn-stat-team-crest img{width:100%;height:100%;object-fit:contain}
.app .fn-stat-team-crest svg{width:35px;height:35px}
.app .fn-crest-fallback{display:flex;align-items:center;justify-content:center;width:100%;height:100%}
.app .fn-crest-fallback[hidden]{display:none}
.app .fn-stat-team-crest img[hidden],.app .fn-lineup-team-crest img[hidden]{display:none}
.app .fn-match-stat-table thead .fn-stat-team-head strong{display:block;margin:0;font-size:11px;font-weight:700;line-height:1.25;overflow-wrap:break-word;white-space:normal;word-break:normal;text-transform:none;letter-spacing:normal;color:#c7d4f0}
.app .lineup-team>h4.fn-lineup-team-heading{display:flex;align-items:center;gap:10px;min-width:0;font-size:15px;line-height:1.3}
.app .fn-lineup-team-crest{display:flex;align-items:center;justify-content:center;flex:0 0 38px;width:38px;height:38px;color:#9fb4e7}
.app .fn-lineup-team-crest img{width:100%;height:100%;object-fit:contain}
.app .fn-lineup-team-crest svg{width:28px;height:28px}
.app .fn-lineup-team-heading>span:last-child{min-width:0;overflow-wrap:break-word}
.app .lineup-grid{grid-template-columns:repeat(2,minmax(0,1fr));min-width:0}
.app .lineup-team,.app .fn-lineup-group,.app .fn-lineup-players{min-width:0;width:100%}
.app .fn-lineup-player{display:grid;grid-template-columns:47px minmax(0,1fr);min-width:0;width:100%;align-items:center;gap:12px}
.app .fn-lineup-identity{min-width:0;width:100%}
.app .fn-lineup-identity strong{display:block;font-size:14px;line-height:1.4;word-break:normal;overflow-wrap:break-word;white-space:normal}
.app .fn-lineup-player .fn-position-badge{width:43px;min-width:43px;max-width:43px;min-height:32px;padding:5px 3px;font-size:11px;flex-shrink:0}
@media(max-width:760px){.app .lineup-grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){
 .app .fn-match-stat-table .fn-stat-label-col{width:38%}
 .app .fn-match-stat-table th,.app .fn-match-stat-table td{padding:10px 6px;font-size:12px}
 .app .fn-match-stat-table tbody td{font-size:14px}
 .app .fn-stat-team-crest{width:42px;height:42px}
 .app .fn-match-stat-table thead .fn-stat-team-head strong{font-size:clamp(9px,2.5vw,10px)}
 .app .fn-lineup-team-crest{flex-basis:34px;width:34px;height:34px}
 .app .fn-lineup-player{grid-template-columns:43px minmax(0,1fr);gap:10px}
 .app .fn-lineup-player .fn-position-badge{width:40px;min-width:40px;max-width:40px;font-size:10px}
}
`;

const FN_V39_TEAM_LOGO_STYLES = `
.app .fn-badge-image-fallback{display:inline-flex;align-items:center;justify-content:center;
  flex:0 0 auto;width:48px;height:48px;border-radius:50%;font-size:26px;
  background:rgba(151,176,226,.10);border:1px solid rgba(180,202,244,.20);color:#d9e5ff}
.app .teams .team-identity>.fn-badge-image-fallback{width:clamp(42px,5vw,70px);
  height:clamp(42px,5vw,70px);font-size:28px;line-height:1}
.app .preview-team>.fn-badge-image-fallback,.app .preview-match-club>.fn-badge-image-fallback{
  width:46px;height:46px;font-size:25px}
.app .standing .fn-badge-image-fallback,.app .preview-club .fn-badge-image-fallback,
.app .team-entry .fn-badge-image-fallback{width:32px;height:32px;font-size:20px}
`;

if(!customElements.get('football-news-panel')) customElements.define('football-news-panel',FootballNewsPanel);

/* First-open diagnostics: intentionally local to this panel session. */
