import {screens,performanceModes,androidProfile} from './android-profiles.mjs';
import {lang, mainPreviewUrl} from './i18n.mjs';

const byId = id => document.getElementById(id);
const t = (cn,en,ko) => lang === 'ko' ? ko : lang === 'en' ? en : cn;
// Reference hardware only. Do not pass these figures to the Android emulator.
// Each row: chipset, CPU cores, GPU cores or family, memory options in GB.
// Apple https://support.apple.com/zh-cn/ + 111877/111873/111876/111875/
// 111872/111871/111874/111870/111846/111828/121029/125089/125091/148588/
// 111886/121456/111840/126471/119892/119891. Grouped templates span models.
const proTablet=['M4','9 / 10',10,'8 / 16'];
const duo=['A20 Pro',6,7];
const reference=new Map([
  ['iphone-12-mini',['A14 / A15',6,4]],
  ['iphone-12-pro',['A14 / A15',6,'4 / 5']],
  ['iphone-12-max',['A14 / A15',6,'4 / 5']],
  ['iphone-14-max',['A16',6,5]],
  ['iphone-15-max',['A17 Pro',6,6]],
  ['iphone-16',['A18',6,5]],
  ['iphone-17',['A19',6,5]],
  ['pro-max',['A19 Pro',6,6]],
  ['iphone-duo-in',duo],['iphone-duo-out',duo],
  ['ipad-mini',['A15 / A17 Pro',6,5]],
  ['ipad-10',['A14',6,4]],
  ['ipad-air',['M4',8,9,12]],
  ['ipad-pro-11',proTablet],['ipad-pro-13',proTablet],
  // https://support.google.com/pixelphone/answer/7158570
  ['pixel-9',['Tensor G4',null,null,12]],['pixel-9-pro',['Tensor G4',null,null,16]],
  // Samsung Korea 12 GB, China up to 16 GB. Qualcomm S25 series launch.
  // https://www.samsung.com/cn/smartphones/galaxy-s25/compare/
  // https://www.samsung.com/sec/smartphones/galaxy-s25-ultra/specs/
  ['galaxy-s25-ultra',['Snapdragon 8 Elite for Galaxy',8,'Adreno','12 / 16']],
  // Huawei product specs (URLs in devices.mjs). nova 14 Ultra 12 GB example:
  // https://consumer.huawei.com/cn/support/service-product-query/
  ['mate-80',['Kirin 9020',null,null,'12 / 16']],
  ['mate-70-pro',[null,null,null,'12 / 16']],
  ['pura-80-pro',[null,null,null,12]],
  ['nova-13',['Kirin 8000',8,null,12]],
  ['nova-14-ultra',[null,null,null,12]],
  ['pocket-2',[null,null,null,12]],
]);
for(const side of ['in','out']){
  reference.set('pura-x-'+side,[null,null,null,'12 / 16']);
  reference.set('pura-max-'+side,['Kirin 9030 Pro',null,null,'12 / 16']);
  reference.set('mate-x6-'+side,[null,null,null,12]);
}

function referenceText(id){
  const [chip,cpu,gpu,ram]=reference.get(id)??[];
  const count=n=>n+t(' 核',' cores','코어');
  const model=chip?.replace('Snapdragon 8 Elite',t('骁龙 8 至尊版','Snapdragon 8 Elite','스냅드래곤 8 엘리트')).replace('Kirin ',t('麒麟 ','Kirin ','기린 '));
  return [model,cpu&&'CPU '+count(cpu),gpu&&(gpu==='Adreno'?'Adreno GPU':'GPU '+count(gpu)),ram&&ram+' GB RAM'].filter(Boolean).join(' · ');
}
const idle = t('本机测试模拟器','Local test emulator','로컬 테스트 에뮬레이터');
const errors = {
  shutdown:t('请确认专用测试机已关闭。','Check that the test emulator has stopped.','전용 테스트 에뮬레이터가 종료되었는지 확인하세요.'),
  profile:t('模拟器未能应用该规格，请换一个尺寸再试。','Could not apply this profile. Try another size.','이 화면 사양을 적용할 수 없습니다. 다른 크기를 선택하세요.'),
  busy:t('模拟器正在使用，请先在另一页停止。','Stop the other preview first.','에뮬레이터가 사용 중입니다. 다른 탭에서 미리보기를 먼저 중지하세요.'),
  setup:t('请先配置安卓 SDK 和专用测试机，详见使用说明。','Set up the Android SDK and test emulator first. See USAGE.','사용 설명서에 따라 Android SDK와 전용 테스트 에뮬레이터를 설정하세요.'),
  debug:t('无法确认 ADB 权限。请关闭 Root 或选择可调试的 AOSP 镜像。','Cannot verify ADB privileges. Disable Root or choose a debug AOSP image.','ADB 권한을 확인할 수 없습니다. Root를 끄거나 AOSP 이미지를 선택하세요.'),
  boot:t('模拟器未就绪，请检查虚拟化支持后重试。','Emulator unavailable. Check virtualization and retry.','에뮬레이터가 준비되지 않았습니다. 가상화 지원 여부를 확인하고 다시 시도하세요.'),
  archive:t('请使用通用 APK 或针对这台设备打好的单应用分包。暂不支持 OBB 和多设备集合。','Use a universal APK or a single device-targeted split set. OBB and multi-device sets are unsupported.','범용 APK 또는 기기별 분할 패키지를 선택하세요. OBB 및 여러 기기용 묶음은 지원하지 않습니다.'),
  apk:t('未识别到可启动的应用，请检查安装包。','No launchable app found. Check the package.','실행 가능한 앱이 없습니다. 설치 파일을 확인하세요.'),
  install:t('安装失败，请核对安卓版本、签名和处理器架构。','Install failed. Check Android version, signature and CPU architecture.','설치하지 못했습니다. Android 버전, 앱 서명 및 CPU 아키텍처를 확인하세요.'),
  launch:t('应用未能启动，请检查启动入口。','App did not launch. Check its launcher activity.','앱을 시작하지 못했습니다. 시작 액티비티를 확인하세요.'),
  stream:t('画面连接中断，请重新选择安装包。','Stream disconnected. Select your package again.','화면 연결이 끊겼습니다. APK를 다시 선택하세요.')
};

export function registerCustomScreen(id,name,[w,h]){
  const scale=Math.max(w,h)>1000&&w%2===0&&h%2===0?1:2;
  const dimensions={width:w*scale,height:h*scale,dpi:160*scale};
  const p=androidProfile(id,'light',dimensions);
  screens.set(id,{id,name,...dimensions,dpWidth:p.dpWidth,dpHeight:p.dpHeight});
}

export function mountAndroid(host, stage, saved, changeScreen, lockCatalog, active, warnLimit, orient, rememberPosition, alignActions) {
  const bar=byId('apk-bar'), status=byId('apk-status'), stop=byId('apk-stop'), file=byId('apk-file');
  const drop=document.createElement('div'), pick=document.createElement('button');
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{alpha:false});
  host.querySelector('.empty').hidden=true;
  canvas.id='apk-screen';
  canvas.hidden=true;
  canvas.setAttribute('aria-label',idle);
  drop.id='apk-drop';
  pick.className='primary';
  pick.id='apk-select';
  pick.textContent=t('选择 APK','Choose APK','APK 선택');
  drop.append(pick,document.createTextNode(t('或拖入单个 APK','or drop one APK here','또는 APK 파일 하나를 여기에 놓으세요.')),
    document.createElement('small'));
  drop.lastChild.textContent=t('仅安装到本机测试模拟器','Installs only on the local test emulator','이 컴퓨터의 테스트 에뮬레이터에만 설치됩니다.');
  const shortPick=document.createElement('span');
  shortPick.textContent='APK';shortPick.setAttribute('aria-hidden','true');
  pick.setAttribute('aria-label',pick.textContent);pick.append(shortPick);
  let archives=false;
  const packageType=name=>name.split('.').at(-1).toLowerCase();
  const supported=name=>archives?/[.](apk|xapk|apks)$/i.test(name):/[.]apk$/i.test(name);
  const dragHint=document.createElement('span');
  dragHint.textContent=drop.childNodes[1].textContent;drop.childNodes[1].replaceWith(dragHint);

  function packageProblem(files){
    if(files.length!==1)return t('请一次只选一个安装包。','Choose one package at a time.','설치 파일을 하나만 선택하세요.');
    const {name,size}=files[0];
    if(!size)return t('安装包为空，请重新选择。','The package is empty. Choose another file.','빈 파일입니다. 다른 파일을 선택하세요.');
    if(size>512*1024**2)return t('文件过大，请选择不超过 512 MiB 的安装包。','Choose a package up to 512 MiB.','512MiB 이하의 파일을 선택하세요.');
    if(supported(name))return '';
    return archives?t('请选择 APK、APKS 或 XAPK 文件。','Choose an APK, APKS or XAPK file.','APK, APKS 또는 XAPK 파일을 선택하세요.'):
      t('当前环境只支持单个 APK 文件。','This environment accepts standalone APKs only.','현재 환경은 단일 APK 파일만 지원합니다.');
  }
  const unreadable=t('无法读取安装包，请检查文件后重新选择。','Cannot read the package. Check the file and try again.','설치 파일을 확인하고 다시 선택하세요.');
  const damaged=t('安装包格式无效，请检查文件是否完整。','Invalid package. Check that the file is complete.','설치 파일이 올바르지 않습니다. 파일을 확인하세요.');
  host.append(canvas,drop);
  bar.hidden=false;
  let ready=idle;
  status.textContent=ready;
  let session,stopping=false;
  const performanceMode=byId('android-performance');
  const pause=byId('android-pause'), locked=byId('android-locked');
  for(const id of performanceModes.keys()){
    const name=id==='light'?t('轻量','Light','경량'):t('均衡','Balanced','균형');
    performanceMode.add(new Option(name,id));
  }
  let screenId=screens.has(saved?.screen)?saved.screen:'galaxy-s25-ultra';
  performanceMode.value=performanceModes.has(saved?.mode)?saved.mode:'light';
  pause.checked=saved?.pause!==false;
  const settings=byId('android-settings'), dimensions=byId('android-dimensions');
  const make=(parent,tag,text='')=>{
    const el=document.createElement(tag);
    el.textContent=text;
    parent.append(el);
    return el;
  };
  const button=(parent,label)=>{
    const el=make(parent,'button',label);
    el.type='button';
    return el;
  };
  const more=button(settings,t('主屏参数','Primary display','기본 화면 설정'));
  const specs=make(settings,'div');
  specs.id='apk-reference';
  make(specs,'span',t('真机参考','Device specs','실기기 사양'));
  const specItems=make(specs,'div');
  let shownKeys='';
  function showReferences(){
    const keys=[screenId,...peerIds].filter(key=>reference.has(key));
    specs.hidden=!keys.length;
    if(shownKeys===keys.join())return;
    shownKeys=keys.join();
    specItems.replaceChildren();
    for(const key of keys){
      const row=make(specItems,'div');
      make(row,'strong',screens.get(key).name);
      make(row,'span',referenceText(key));
    }
  }
  const fields=make(settings,'div');
  fields.id='apk-options';
  const perfButton=button(settings,t('模拟器性能','Emulator performance','에뮬레이터 성능'));
  function expand(on,performance=false){
    perfButton.setAttribute('aria-expanded',String(on&&performance));
    if(on){
      screenGroup.hidden=performance;
      resources.hidden=scope.hidden=!performance;
    }
    fields.hidden=!on;
    more.setAttribute('aria-expanded',String(on&&!performance));
  }
  more.setAttribute('aria-controls',fields.id);
  perfButton.setAttribute('aria-controls',fields.id);
  expand(false);

  const number=(label,min,max,step)=>{
    const el=make(make(fields,'label',label),'input');
    Object.assign(el,{type:'number',min,max,step,required:true});
    return el;
  };
  const width=number(t('宽 px','Width px','너비(px)'),320,3200,2);
  const height=number(t('高 px','Height px','높이(px)'),320,3200,2);
  const dpi=number('DPI',120,640,1);
  const choice=(label,options)=>{
    const el=make(make(fields,'label',label),'select');
    for(const [value,name] of options) el.add(new Option(name,value));
    return el;
  };
  const cores=choice('CPU',[2,4,6,8].map(n=>[n,n+t(' 核',' cores','코어')]));
  const memory=choice(t('内存','RAM','메모리'),[2,3,4,6,8].map(n=>[n*1024,n+' GB']));
  const gpu=choice(t('图形渲染','Graphics','그래픽 렌더링'),[['auto',t('自动','Auto','자동')],['host',t('电脑显卡','Host GPU','PC 그래픽 카드')],['software',t('软件兼容','Software','소프트웨어')]]);
  const quality=choice(t('副屏画质','Secondary quality','보조 화면 화질'),[
    ['auto',t('自动','Auto','자동')],['eco',t('节省资源','Economy','절약')],['sharp',t('清晰优先','Detail','선명하게')]
  ]);
  if(['eco','sharp'].includes(saved?.quality))quality.value=saved.quality;
  const toggle=(label,checked)=>{
    const holder=make(settings,'label');
    const input=make(holder,'input');
    input.type='checkbox';input.checked=checked;
    holder.append(label);
    return input;
  };
  const linked=toggle(t('同步同一应用','Sync same app','같은 앱 동기화'),saved?.linked!==false);
  linked.parentElement.className='apk-link';
  linked.title=t('按相对位置同步点击和滑动。布局不同可能点错，提交前请关闭。','Mirrors relative taps and swipes. Disable before submitting or if layouts differ.','상대 위치로 탭과 스와이프를 동기화합니다. 제출 전이나 배치가 다르면 끄세요.');
  const showRate=toggle(t('显示帧率','Show FPS','FPS 표시'),!!saved?.showRate);
  showRate.title=t('预览每秒更新次数，不代表应用内部帧率','Preview updates per second, not app FPS','앱 내부 FPS가 아닌 미리보기 갱신 횟수');
  const askStop=toggle(t('停止前确认','Confirm stop','중지 확인'),!!saved?.askStop);
  const viewButtons=[
    button(settings,t('显示','Display','화면')),
    button(settings,t('声音','Audio','소리')),
    button(settings,t('窗口与退出','Window & exit','창 및 종료')),
    button(settings,t('开发','Dev','개발'))
  ];
  const viewPanel=make(settings,'div');
  viewPanel.id='apk-display-options';
  let openView=null;
  function viewOpen(trigger){
    openView=trigger||null;
    viewPanel.hidden=!trigger;
    viewButtons.forEach(b=>b.setAttribute('aria-expanded',String(b===trigger)));
    if(trigger){
      expand(false);
      [pictureGroup,audioGroup,windowGroup,devGroup].forEach((section,i)=>section.hidden=trigger!==viewButtons[i]);
    }
  }
  viewOpen(false);
  viewPanel.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.stopPropagation();openView?.focus();viewOpen(false);settings.scrollTop=0}
  });
  for(const trigger of viewButtons){
    trigger.setAttribute('aria-controls',viewPanel.id);
    trigger.onclick=()=>{
      viewOpen(trigger===openView?null:trigger);
      revealOptions(trigger,viewPanel);
    };
  }
  function revealOptions(trigger,panel){
    if(panel.hidden){settings.scrollTop=0;return}
    // Keep the selected trigger reachable even when the whole panel cannot fit.
    const top=settings.getBoundingClientRect().top;

    const bottom=panel.getBoundingClientRect().bottom;
    const anchor=trigger.closest('.apk-actions')||trigger;
    const limit=anchor.getBoundingClientRect().top-top-3;
    if(bottom-top>settings.clientHeight||limit<0)settings.scrollTop+=limit;
  }
  for(const trigger of [more,perfButton])trigger.onclick=()=>{
    const open=trigger.getAttribute('aria-expanded')!=='true';
    if(open)viewOpen(false);
    expand(open,trigger===perfButton);
    revealOptions(trigger,fields);
  };
  const style=choice(t('画面风格','Appearance','화면 스타일'),[
    ['normal',t('原色','Original','기본')],['bright',t('鲜艳','Vivid','선명하게')],
    ['warm',t('暖色','Warm','따뜻하게')],['gray',t('灰度','Grayscale','흑백')]]);
  style.value=['normal','bright','warm','gray'].includes(saved?.style)?saved.style:'normal';
  const maxRate=choice(t('预览帧率上限','Preview limit','미리보기 한도'),[5,10,15,30,60].map(x=>[x,x+' FPS']));
  maxRate.value=String([5,10,15,30,60].includes(saved?.maxRate)?saved.maxRate:60);
  const idleRate=choice(t('离开预览时','When unfocused','포커스 해제 시'),[[0,t('关闭','Off','끄기')],...[1,2,5,10].map(x=>[x,x+' FPS'])]);
  idleRate.value=String([0,1,2,5,10].includes(saved?.idleRate)?saved.idleRate:2);
  const fixed=toggle(t('锁定边框尺寸','Lock edge resizing','테두리 크기 잠금'),!!saved?.fixed);
  const follow=toggle(t('跟随应用旋转','Follow app rotation','앱 회전 따르기'),saved?.follow!==false);
  const keep=toggle(t('记住位置与大小','Remember layout','위치 및 크기 기억'),saved?.rememberLayout!==false);
  function viewSettings(){
    for(const name of ['bright','warm','gray'])stage.classList.toggle('apk-style-'+name,style.value===name);
    document.body.classList.toggle('apk-fixed',fixed.checked);
    rememberPosition(keep.checked);
    for(const p of panels.values()){
      if(!showRate.checked)p.meter.hidden=true;
      updateDirection(p);
    }
  }
  function updateDirection(p){
    const native=screens.get(p.key);
    const landscape=p.canvas.width>p.canvas.height;
    const turn=follow.checked&&p.drawn?landscape!==(native.width>native.height):isTurned(p.key);
    orient(p.key,turn);
  }
  const sound=toggle(t('启用安卓音频','Enable Android audio','Android 오디오 사용'),saved?.audio===true);
  const autoMute=toggle(t('后台静音','Mute in background','백그라운드 음소거'),saved?.autoMute!==false);
  const devices=navigator.mediaDevices;
  const output=choice(t('扬声器','Speaker','스피커'),[['',t('系统默认','System default','시스템 기본값')]]);
  const input=choice(t('麦克风','Microphone','마이크'),[['',t('系统默认','System default','시스템 기본값')]]);
  const mute=button(viewPanel,'');
  const mic=button(viewPanel,'');
  const audioNote=make(viewPanel,'small');
  audioNote.setAttribute('role','status');
  // Keep the original labels, inputs and event targets together.
  function group(title,items){
    const block=make(viewPanel,'section');
    make(block,'h3',title);
    block.append(...items.map(el=>el.parentElement));
    return block;
  }
  const pictureGroup=group(t('画面与帧率','Picture & FPS','화면 및 FPS'),[style,maxRate,idleRate,showRate,quality]);
  make(pictureGroup,'small',t('切到其他窗口时降低投屏帧率，安卓应用继续运行。','When you switch windows, only the preview slows down. Android apps keep running.','다른 창으로 이동하면 미리보기만 느려지며 앱은 계속 실행됩니다.'));
  const windowGroup=group(t('窗口与退出','Window & exit','창 및 종료'),[fixed,follow,keep,askStop]);
  const audioGroup=group(t('声音','Audio','소리'),[sound,autoMute]);
  pictureGroup.className='apk-picture';
  windowGroup.className='apk-window';
  audioGroup.className='apk-sound';
  for(const group of [pictureGroup,windowGroup,audioGroup])group.querySelector('h3').className='sr';
  for(const [field,action] of [[output,mute],[input,mic]]){
    const row=make(audioGroup,'div');
    row.className='apk-audio-row';
    row.append(field.parentElement,action);
  }
  audioGroup.append(audioNote);
  const devGroup=group(t('开发与调试','Developer tools','개발 도구'),[]);

  devGroup.className='apk-dev';
  const devTitle=devGroup.querySelector('h3');
  const keepActive=toggle(t('减少后台限制','Reduce idle restrictions','백그라운드 제한 완화'),false);

  const elevated=toggle('ADB Root',false);
  const bridge=toggle(t('网络桥接','Network bridge','네트워크 브리지'),false);
  const phone=make(make(devGroup,'label',t('模拟号码','Test number','테스트 번호')),'input');
  phone.type='tel';phone.autocomplete='off';phone.spellcheck=false;
  phone.placeholder=t('可选，7–15 位数字','Optional, 7–15 digits','선택, 7~15자리');
  const phoneError=make(devGroup,'small');
  phoneError.id='apk-number-error';phoneError.setAttribute('role','alert');

  function checkPhone(){
    const valid=!phone.value.trim()||/^\+?[0-9]{7,15}$/.test(phone.value.trim());
    phone.setAttribute('aria-invalid',String(!valid));
    phoneError.textContent=valid?'':t('请输入 7 至 15 位数字，可在开头加 +。','Enter 7–15 digits with an optional leading +.','숫자 7~15자리, 맨 앞 + 가능');
    return valid;
  }
  phone.onblur=checkPhone;
  phone.oninput=()=>{if(phoneError.textContent)checkPhone()};

  function settingRow(el,id){
    const row=make(devGroup,'div');
    row.className='apk-dev-row';
    row.append(el.parentElement);
    const note=make(row,'small');
    note.id='apk-'+id+'-note';
    el.setAttribute('aria-describedby',note.id);
    return note;
  }
  const rootHint=settingRow(elevated,'root');
  const bridgeHint=settingRow(bridge,'bridge');
  const idleHint=settingRow(keepActive,'idle');
  idleHint.textContent=t('减少应用休眠，系统仍可结束进程。','Limits Doze for test apps. Android can still stop them.','앱 절전을 줄이지만 시스템에서 종료할 수 있습니다.');
  const numberRow=make(devGroup,'div');
  numberRow.className='apk-dev-row';
  numberRow.append(phone.parentElement,phoneError);
  const numberHint=make(numberRow,'small',t('请只填虚构的测试号码。','Use a fictional test number.','가상의 테스트 번호만 입력하세요.'));
  numberHint.id='apk-phone-note';
  phone.setAttribute('aria-describedby',numberHint.id+' '+phoneError.id);
  const actionsDev=make(devGroup,'div');
  const inspect=button(actionsDev,t('读取设备信息','Inspect device','기기 정보'));
  const send=button(actionsDev,t('传入文件','Send file','파일 보내기'));
  const files=button(actionsDev,t('接收文件','Get files','파일 받기'));
  const picker=make(actionsDev,'input');picker.type='file';picker.multiple=true;picker.hidden=true;
  actionsDev.className='apk-dev-actions';
  const hint=make(devGroup,'small');
  const report=make(devGroup,'output');report.setAttribute('aria-live','polite');

  const devTools=make(devGroup,'div');
  devTools.className='apk-dev-tools';
  devTools.append(actionsDev,hint,report);
  let hasBridge=false;
  function devState(){
    const aosp=available.some(x=>x.name===system.value&&x.aosp);
    if(!aosp)elevated.checked=false;
    if(!hasBridge)bridge.checked=false;
    elevated.disabled=!aosp||bridge.checked||!!session;
    bridge.disabled=!hasBridge||elevated.checked||!!session;

    phone.disabled=keepActive.disabled=!!session;
    rootHint.textContent=!aosp?t('需要可调试的 AOSP 镜像。','Requires a debug AOSP image.','디버그 AOSP 이미지가 필요합니다.'):
      bridge.checked?t('先关闭网络桥接。','Turn off bridging first.','먼저 브리지를 끄세요.'):
      t('只提升 ADB 调试权限，应用仍用普通权限。','Elevates ADB only. Apps retain normal permissions.','ADB 권한만 높입니다. 앱 권한은 그대로입니다.');
    bridgeHint.textContent=!hasBridge?t('未配置专用桥接网卡。','No dedicated bridged adapter configured.','전용 브리지 어댑터가 없습니다.'):
      elevated.checked?t('先关闭 ADB Root。','Turn off ADB Root first.','먼저 ADB Root를 끄세요.'):
      t('测试机会连接到局域网。','Connects the emulator to the LAN.','테스트 기기를 LAN에 연결합니다.');
    actionsDev.hidden=!session?.title;
    devGroup.classList.toggle('apk-running',!actionsDev.hidden);
    if(actionsDev.hidden&&devTools!==devGroup.lastElementChild)devGroup.append(devTools);
    if(!actionsDev.hidden&&devTools!==devGroup.firstElementChild)devGroup.prepend(devTools);
    devTitle.textContent=actionsDev.hidden?t('仅本次启动','This launch only','이번 실행에만 적용'):
      t('本次启动设置','Launch settings','실행 설정');
    hint.textContent=actionsDev.hidden?t('启动应用后可查看 ADB、机型、图形信息并传输文件。','Launch an app to inspect ADB, model and graphics or transfer files.','앱 실행 후 ADB, 모델, 그래픽을 확인하고 파일을 전송할 수 있습니다.'):
      t('交换目录 Download/DevicePreview · 单文件最多 32 MiB，重名不覆盖，停止后清空。','Download/DevicePreview · 32 MiB per file. No overwrite. Cleared on stop.','Download/DevicePreview · 파일당 32MiB, 덮어쓰기 없이 종료 시 삭제됩니다.');
  }
  elevated.onchange=bridge.onchange=devState;
  send.onclick=()=>picker.click();
  const problem=t('操作失败，请检查文件名、设备状态后重试。','Check the file name and device, then retry.','파일 이름과 기기 상태를 확인하세요.');

  function showDevice(data){
    const grid=document.createElement('dl');
    function entry(label,value){
      if(!value)return;
      make(grid,'dt',label);
      make(grid,'dd',value);
    }
    entry('ADB',data.serial+' · '+(data.uid==='0'?'Root':'UID '+data.uid));
    entry(t('系统机型','Model','시스템 모델'),[data.model,'API '+data.api,data.abi].join(' · '));
    entry(t('系统刷新','Refresh','시스템 주사율'),data.refresh&&data.refresh+' Hz');
    entry(t('系统报告渲染率','Render rate','렌더링 속도'),data.hz&&data.hz+' Hz');
    entry(t('指定 Vulkan','Requested GPU','요청한 GPU'),data.requested);
    entry('Vulkan',data.vk?.length?data.vk.join(', '):t('未检测到设备','No device detected','기기 미감지'));
    entry('OpenGL ES',data.gl);
    if(keepActive.checked)entry(t('低电耗豁免','Doze exception','절전 예외'),data.idleExempt?.join(', ')||t('未确认','Unverified','미확인'));
    report.replaceChildren(grid);
    if(openView===viewButtons[3])revealOptions(viewButtons[3],viewPanel);
  }
  async function devCall(path,file,name,progress){
    const s=session;
    if(!s?.title||s.devBusy)return;
    s.devBusy=true;
    for(const el of [send,files,inspect])el.disabled=true;
    report.textContent=progress||t('处理中…','Working…','처리 중…');
    try{
      const response=await request(s,path,file,0,undefined,name?{'X-File':encodeURIComponent(name)}:{});
      if(!response.ok)throw Error(String(response.status));
      const data=path==='export'?await response.blob():await response.json();
      if(session!==s)return;
      if(path==='inspect'){
        showDevice(data);
      }else if(path==='files'){
        report.textContent=data.length?'':t('交换目录为空。','No files available.','파일이 없습니다.');

        for(const entry of data){
          const save=button(report,'↓ '+entry);
          save.onclick=async()=>{
            await devCall('export',undefined,entry);
            if(session===s){files.focus({preventScroll:true});report.scrollIntoView({block:'nearest'})}
          };
        }
      }else if(path==='export'){
        const a=document.createElement('a');
        a.href=URL.createObjectURL(data);a.download=name;a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        report.textContent=t('已请求保存 ','Save requested: ','저장 요청 ')+name;
      }else report.textContent=t('已传入 ','Sent ','전송됨 ')+name;
      return true;
    }catch(e){
      if(session===s)report.textContent=path==='inspect'?t('无法读取设备信息，请检查模拟器是否仍在运行。','Cannot inspect this device. Check that the emulator is running.','에뮬레이터가 실행 중인지 확인하세요.'):e.message==='409'?t('文件重名或设备忙，请改名或重试。','Name exists or device busy. Rename or retry.','파일이 있거나 기기가 사용 중입니다.'):e.message==='413'?t('请选择 1 字节至 32 MiB 的文件。','Choose a file from 1 byte to 32 MiB.','1바이트~32MiB 파일을 선택하세요.'):problem;
    }finally{
      s.devBusy=false;
      if(s===session)for(const el of [send,files,inspect])el.disabled=false;
    }
  }
  picker.onchange=async()=>{
    const selected=Array.from(picker.files??[]),s=session;
    picker.value='';
    if(selected.some(f=>!f.size||f.size>32*1024**2)){
      report.textContent=t('每个文件需为 1 字节至 32 MiB。','Each file must be 1 byte to 32 MiB.','파일당 1바이트~32MiB만 가능합니다.');
      return;
    }
    let sent=0;
    for(const file of selected){
      if(!s||session!==s)return;
      const ok=await devCall('import',file,file.name,(sent+1)+' / '+selected.length+' · '+file.name);
      if(session!==s)return;
      if(!ok){
        report.textContent=sent+' / '+selected.length+' · '+file.name+' · '+report.textContent;
        return;
      }
      sent++;
    }
    if(sent>1)report.textContent=t('已传入 ','Sent ','전송됨 ')+sent+' / '+selected.length;
  };
  inspect.onclick=()=>devCall('inspect');
  files.onclick=()=>devCall('files');

  const audioError=t('音频不可用，请检查权限、设备或重启预览。','Check audio permissions and devices, or restart preview.','오디오 권한과 장치를 확인하거나 미리보기를 다시 시작하세요.');
  const micLabel=t('开启麦克风','Enable mic','마이크 켜기');
  const micOff=t('关闭麦克风','Disable mic','마이크 끄기');
  const chooseOutput=t('选择其他设备…','Choose another…','다른 장치 선택…');
  function soundUI(){
    const live=!!session?.title&&sound.checked;
    for(const el of [autoMute.parentElement,mute,output.parentElement,input.parentElement,mic])el.hidden=!sound.checked;
    mic.disabled=!live||!devices?.getUserMedia||!window.AudioWorkletNode;
    mute.disabled=!live;
    mute.textContent=session?.muted?t('恢复声音','Unmute','음소거 해제'):t('静音','Mute','음소거');
    mic.textContent=session?.mic?micOff:micLabel;
    mic.setAttribute('aria-pressed',String(!!session?.mic));
    input.disabled=!!session?.mic;
    output.disabled=!(window.AudioContext?.prototype.setSinkId||window.HTMLMediaElement?.prototype.setSinkId);
    if(!sound.checked&&session)audioNote.textContent=t('本次未启用音频。请先停止预览，再开启音频。','Stop the preview to enable audio for the next launch.','미리보기를 중지한 후 오디오를 켜세요.');
    else if(!sound.checked)audioNote.textContent=t('启动前开启，所有屏幕共用音频。麦克风需单独开启。','Enable before launch. All screens share audio. Microphone access is separate.','시작 전에 켜세요. 모든 화면이 소리를 공유하며 마이크는 별도로 켭니다.');
    else if(!live&&!session)audioNote.textContent=t('启动应用后可静音或开启麦克风。','Launch an app to mute or turn on the microphone.','앱 실행 후 음소거하거나 마이크를 켤 수 있습니다.');
  }
  let enumeration=0;
  async function updateAudioDevices(){
    if(!sound.checked||!devices?.enumerateDevices)return;
    const version=++enumeration;
    const available=await devices.enumerateDevices().catch(()=>null);
    if(!available||!sound.checked||version!==enumeration)return;
    if(output.disabled)audioNote.textContent=t('此浏览器仅支持系统默认扬声器。','Only the system speaker is available in this browser.','이 브라우저는 기본 스피커만 지원합니다.');
    for(const [select,kind] of [[output,'audiooutput'],[input,'audioinput']]){
      const previous=select.value;
      select.length=1;
      for(const row of available)if(row.kind===kind&&row.label&&row.deviceId&&row.deviceId!=='default')
        select.add(new Option(row.label,row.deviceId));
      if(select===output&&devices.selectAudioOutput)select.add(new Option(chooseOutput,'choose'));
      if([...select.options].some(o=>o.value===previous))select.value=previous;
    }
  }
  devices?.addEventListener?.('devicechange',async()=>{
    if(!sound.checked)return;
    const s=session,previous=output.value;
    await updateAudioDevices();
    if(!previous||output.value||s!==session||!s?.context||(s.player??s.context).sinkId!==previous)return;
    // Do not silently switch playback from disconnected headphones to speakers.
    s.muted=true;audioVisibility();soundUI();
    audioNote.textContent=audioError;
  });
  function closeMic(s){
    if(!s?.mic)return;
    const m=s.mic;
    s.mic=null;
    m.node?.disconnect();m.source?.disconnect();
    m.stream?.getTracks().forEach(track=>track.stop());
    if(s===session)void request(s,'mic-stop').catch(()=>{});
    soundUI();
  }
  function audioVisibility(){
    const s=session;
    if(document.hidden)closeMic(s);
    if(!s?.gain)return;
    const silent=s.muted||(autoMute.checked&&document.hidden);
    s.gain.gain.value=silent?0:1;
    if(silent){
      s.speaker?.abort();
      for(const source of s.queued??[]){source.stop();source.disconnect()}
      s.queued?.clear();s.speaker=null;
    }else if(!s.speaker&&s.title)void play(s);
  }
  async function openAudio(s){
    if(!s.context){
      s.context=new AudioContext({sampleRate:48000,latencyHint:'interactive'});
      s.gain=s.context.createGain();
      if(!s.context.setSinkId&&window.HTMLMediaElement?.prototype.setSinkId){
        s.player=new Audio();
        const destination=s.context.createMediaStreamDestination();
        s.gain.connect(destination);
        s.player.srcObject=destination.stream;
      }else s.gain.connect(s.context.destination);
      s.gain.gain.value=0;
    }
    await s.context.resume();
    if(session!==s)return;
    const sink=s.player??s.context;
    if(sink.setSinkId&&sink.sinkId!==output.value&&output.value!=='choose')await sink.setSinkId(output.value);
    if(s.player&&session===s)await s.player.play();
  }
  async function play(s){
    const token=s.speaker=new AbortController();
    try{
      await openAudio(s);
      if(token.signal.aborted||s!==session)return;
      let response=await request(s,'audio',undefined,0,token.signal);
      // On quick foreground returns, the previous output may still be closing.
      if(response.status===409){
        await new Promise(resolve=>setTimeout(resolve,150));
        if(token.signal.aborted||session!==s)return;
        response=await request(s,'audio',undefined,0,token.signal);
      }
      if(!response.ok)throw Error();
      const reader=response.body.getReader(),ctx=s.context;
      let next=0,rest=new Uint8Array();
      for(;;){
        const {done,value}=await reader.read();
        if(done)throw Error();
        if(token.signal.aborted||session!==s)return;
        const bytes=new Uint8Array(rest.length+value.length);
        bytes.set(rest);bytes.set(value,rest.length);
        const n=Math.floor(bytes.length/4);
        rest=bytes.slice(n*4);
        if(!n||next>ctx.currentTime+.24)continue;
        const audio=ctx.createBuffer(2,n,48000),pcm=new Int16Array(bytes.buffer,0,n*2);
        const l=audio.getChannelData(0),r=audio.getChannelData(1);
        for(let i=0;i<n;i++){l[i]=pcm[2*i]/32768;r[i]=pcm[2*i+1]/32768}
        const source=ctx.createBufferSource();
        source.buffer=audio;source.connect(s.gain);
        next=Math.max(ctx.currentTime+.018,next);
        (s.queued??=new Set()).add(source);
        source.onended=()=>{s.queued.delete(source);source.disconnect()};
        source.start(next);next+=audio.duration;
      }
    }catch{
      if(s===session&&!token.signal.aborted){
        s.speaker=null;s.muted=true;audioNote.textContent=audioError;soundUI();
      }
    }
  }
  mic.onclick=async()=>{
    const s=session;
    if(!s?.title||!sound.checked||document.hidden)return;
    if(s.mic)return closeMic(s);
    audioNote.textContent='';
    const m=s.mic={};soundUI();
    try{
      const stream=await devices.getUserMedia({audio:input.value?{deviceId:{exact:input.value}}:true,video:false});
      if(s!==session||s.mic!==m||document.hidden){stream.getTracks().forEach(t=>t.stop());if(s.mic===m)closeMic(s);return}
      m.stream=stream;
      void updateAudioDevices();
      stream.getAudioTracks()[0].onended=()=>{if(m===s.mic)closeMic(s)};
      await openAudio(s);
      s.worklet??=s.context.audioWorklet.addModule('/android-mic.js');
      await s.worklet;
      if(s.mic!==m)return;
      m.source=s.context.createMediaStreamSource(stream);
      m.node=new AudioWorkletNode(s.context,'preview-mic',{numberOfOutputs:0,channelCount:1,channelCountMode:'explicit'});
      m.node.port.onmessage=async({data})=>{
        if(s!==session||s.mic!==m||m.sending)return;
        m.sending=true;
        try{
          if(!(await request(s,'mic',data.buffer)).ok)throw Error();
        }catch{
          if(s.mic===m){closeMic(s);audioNote.textContent=audioError}
        }finally{m.sending=false}
      };
      m.source.connect(m.node);
    }catch{if(s.mic===m){closeMic(s);audioNote.textContent=audioError}}
  };
  mute.onclick=()=>{if(session){audioNote.textContent='';session.muted=!session.muted;audioVisibility();soundUI()}};
  output.onchange=async()=>{
    try{
      if(output.value==='choose'){
        const device=await devices.selectAudioOutput();
        await updateAudioDevices();
        if(![...output.options].some(o=>o.value===device.deviceId))output.add(new Option(device.label||device.kind,device.deviceId));
        output.value=device.deviceId;
      }
      if(session?.context)await (session.player??session.context).setSinkId(output.value);
      audioNote.textContent='';
    }catch{output.value=(session?.player??session?.context)?.sinkId||'';audioNote.textContent=audioError}
  };
  sound.onchange=()=>{soundUI();void updateAudioDevices();updateSettings();revealOptions(viewButtons[1],viewPanel)};
  autoMute.onchange=()=>{audioVisibility();updateSettings()};
  soundUI();void updateAudioDevices();
  const peerIds=Array.isArray(saved?.peers)?[...new Set(saved.peers.filter(k=>screens.has(k)&&k!==screenId))].slice(0,3):[];
  const panels=new Map();
  const replaceLabel=t('更换应用','Change app','앱 변경');
  const waiting=t('跟随主屏打开应用','Opens the main app','기본 화면과 같은 앱 열기');
  const missing=t('应用未在此屏独立打开，可更换应用','App did not open independently. Try another APK.','이 화면에서 독립 실행되지 않았습니다. 다른 APK를 선택하세요.');
  const rotatedPeers=new Set(peerIds.filter(id=>Array.isArray(saved?.rotatedPeers)&&saved.rotatedPeers.includes(id)));
  const isTurned=id=>id===screenId?rotated:rotatedPeers.has(id);
  const limitFps=choice(t('刷新率上限','Refresh limit','새로고침 한도'),[15,30,60,90,120].map(n=>[n,n+' Hz']));
  limitFps.value=String([15,30,60,90,120].includes(saved?.fps)?saved.fps:60);
  function attach(){
    const keys=[screenId,...peerIds];
    const tiles=changeScreen(keys,isTurned);
    qualityNote.hidden=quality.parentElement.hidden=comparison.hidden=!peerIds.length;
    for(const [id,p] of panels)if(!keys.includes(id)){p.change.remove();p.note.remove();p.meter.remove();if(p.canvas!==canvas)p.canvas.remove();panels.delete(id)}
    keys.forEach((id,i)=>{
      const tile=tiles[i], box=tile.viewportHost;
      tile.empty.hidden=true;
      let p=panels.get(id);
      if(p&&p.canvas===canvas&&i){p.change.remove();p.note.remove();p.meter.remove();panels.delete(id);p=null}
      if(p&&p.canvas!==canvas&&!i){p.change.remove();p.note.remove();p.meter.remove();p.canvas.remove();panels.delete(id);p=null}
      if(!p){
        const surface=i?make(box,'canvas'):canvas;
        if(i){surface.className='apk-peer';surface.hidden=true;surface.tabIndex=0;surface.setAttribute('aria-label',screens.get(id).name);bindInput(surface)}
        const note=make(box,'div');note.className='apk-wait';
        const hint=make(note,'span',waiting);
        const change=button(tile.root.querySelector('.frame-actions'),replaceLabel);
        change.className='apk-switch';change.hidden=true;
        tile.rotate.before(change);
        const browse=make(note,'input');
        browse.type='file';browse.accept=file.accept;browse.hidden=true;
        change.onclick=()=>{browse.accept=file.accept;browse.click()};
        const retry=button(note,replaceLabel);
        retry.hidden=true;retry.onclick=change.onclick;
        const meter=make(box,'span');meter.className='apk-meter';meter.hidden=true;
        p={key:id,meter,canvas:surface,note,hint,change,retry,visible:true,count:0,stamp:0};
        browse.onchange=()=>{if(browse.files.length)void replace(p,browse.files[0]);browse.value=''};
        panels.set(id,p);
      }
      p.index=i;
      p.note.hidden=!i;
      if(!i)box.append(canvas,drop);
    });
  }
  function validViews(valid){
    for(const p of panels.values()){
      const ok=!!valid[p.index];
      p.change.hidden=false;
      p.retry.hidden=ok;
      p.note.hidden=ok;
      p.hint.textContent=missing;
      p.canvas.hidden=!ok||!p.drawn;
      p.failed=!ok;
      p.refreshPeer?.();
    }
    alignActions();
  }
  async function replace(p,apk){
    const s=session;
    if(!s||s.busy||!apk)return;
    const issue=packageProblem([apk]);
    if(issue){status.textContent=issue;settings.scrollTop=0;return}
    s.busy=true;
    status.textContent=t('正在安装…','Installing…','설치 중…');
    try{
      const r=await request(s,'replace',apk,p.index,undefined,{'X-Package-Format':packageType(apk.name)});
      if(!r.ok)throw Error(await r.text());
      const result=await r.json();
      if(s!==session)return;
      p.change.title=p.name=apk.name;
      s.title=t('多屏对比','Compare screens','화면 비교')+' · '+[...new Set([...panels.values()].map(p=>p.name))].join(' / ');
      validViews(result.valid);
      refreshTargets(s,[p.index]);
      status.textContent=s.title;
    }catch(e){
      if(s===session)status.textContent=e.message==='archive'?errors.archive:e.message==='conflict'?t('同一系统不能同时安装同一应用的两个版本。','Two versions of one app cannot share a system.','같은 앱의 두 버전을 동시에 설치할 수 없습니다.'):errors.install;
    }finally{s.busy=false}
  }
  function tick(p){
    p.drawn=true;
    if(!p.failed)p.canvas.hidden=false;
    const orientation=p.canvas.width>p.canvas.height;
    if(p.landscape!==orientation){p.landscape=orientation;updateDirection(p)}
    if(showRate.checked)p.count++;
  }
  function refreshMeters(){
    const now=performance.now();
    for(const p of panels.values()){
      const fps=p.stamp?Math.round(p.count*1000/(now-p.stamp)):p.count;
      p.count=0;p.stamp=now;
      p.meter.hidden=!showRate.checked||p.canvas.hidden||background();
      if(!p.meter.hidden)p.meter.textContent=fps+' FPS';
    }
  }
  const slowRate=()=>document.hidden||!document.hasFocus()?Number(idleRate.value):0;
  async function peerStream(s,p){
    let errors=0;
    const painter=p.canvas.getContext('2d',{alpha:false});
    let generation=0,release,wake,paused=false,stamp='',fast=false,unchanged=0;
    const wait=ms=>new Promise(resolve=>{
      const timer=setTimeout(()=>{wake=null;resolve()},ms);
      wake=()=>{clearTimeout(timer);wake=null;resolve()};
    });
    // One request at a time. Back off on slow captures without starving motion.
    let captureMs=0, lastEdge=0;
    p.inputAt=-Infinity;
    p.visible=true;
    p.activatePeer=()=>{p.inputAt=performance.now();unchanged=0;if(!paused)wake?.()};
    p.refreshPeer=()=>{
      const next=background()||p.failed||!p.visible;
      if(next===paused){if(!paused)wake?.();return}
      paused=next;
      generation++;stamp='';unchanged=0;
      clearTimeout(release);
      if(paused)release=setTimeout(()=>{
        if(session!==s||!paused)return;
        p.canvas.hidden=p.meter.hidden=true;
        p.canvas.width=p.canvas.height=1;
        p.drawn=false;p.count=p.stamp=0;
      },15000);
      captureMs=0;wake?.();
    };
    // The screen container stays measurable when the canvas buffer is released.
    const observer=new IntersectionObserver(entries=>{
      p.visible=entries.at(-1).isIntersecting;
      p.refreshPeer?.();
    },{root:stage});
    observer.observe(p.canvas.parentElement);
    p.refreshPeer();
    const stop=()=>{clearTimeout(release);wake?.()};
    s.abort.signal.addEventListener('abort',stop,{once:true});
    try{
      while(s===session&&!s.abort.signal.aborted){
        if(paused){await wait(60000);continue}
        const batch=generation;
        const started=performance.now();
        try{
          const rect=p.canvas.parentElement.getBoundingClientRect();
          // Restore full detail after motion stops. A resolution change alone
          // must not be interpreted as new motion or the stream will oscillate.
          const limit=quality.value==='eco'?768:quality.value==='auto'&&unchanged<=5?960:4096;
          const edge=Math.min(limit,Math.max(320,64*Math.ceil(Math.max(rect.width,rect.height)*devicePixelRatio/64)));
          const r=await request(s,'peer',undefined,p.index,undefined,{'X-Peer-Edge':String(edge),'X-Last-Frame':stamp});
          if(!r.ok)throw Error('stream');
          if(batch!==generation||session!==s)continue;
          fast=r.headers.has('X-Preview-Fast');

          if(r.status===204){
            unchanged++;
            if(!p.failed)p.note.hidden=true;
          }else{
            const image=await createImageBitmap(await r.blob());
            try{
              if(s!==session)return;
              if(batch!==generation)continue;
              const dims=r.headers.get('X-Preview-Size')?.split('x').map(Number);
              const [w,h]=dims??[image.width,image.height];
              if(w!==p.canvas.width||h!==p.canvas.height){
                p.canvas.width=w;p.canvas.height=h;
              }
              painter.drawImage(image,0,0,w,h);
            }finally{image.close()}
            if(!p.failed)p.note.hidden=true;
            stamp=r.headers.get('X-Frame')||'';
            if(lastEdge===edge||!fast)unchanged=0;
            else if(unchanged>5)unchanged++;
            tick(p);
          }
          lastEdge=edge;
          errors=0;
        }catch{
          if(session!==s)return;
          if(batch!==generation)continue;
          if(++errors>=3){
            p.hint.textContent=t('副屏连接中断，正在重试…','Reconnecting display…','화면 재연결 중…');
            p.note.hidden=false;
          }
        }
        if(batch!==generation)continue;
        const activeNow=active()===p.index||performance.now()-p.inputAt<1000;
        // Bound work for large canvases, idle views and native screenshots.
        let interval=activeNow?120:400;
        if(fast){
          const cost=performance.now()-started;
          captureMs=captureMs?captureMs*.8+cost*.2:cost;
          const target=quality.value==='eco'?50:33;
          interval=Math.max(target,Math.min(100,captureMs*(activeNow?1.1:1.25)));
        }
        if(fast&&unchanged>5&&!(unchanged===6&&quality.value==='auto'))interval=activeNow?160:400;
        const period=errors?900:Math.max(1000/+maxRate.value,slowRate()?1000/slowRate():0,interval);
        await wait(Math.max(fast?4:10,period-(performance.now()-started)));
      }
    }finally{
      observer.disconnect();stop();s.abort.signal.removeEventListener('abort',stop);
      p.activatePeer=p.refreshPeer=null;
    }
  }
  const system=choice(t('安卓版本','Android version','Android 버전'),[['device-preview',t('默认','Default','기본값')]]);
  let preferredAvd=saved?.avd?.replace?.(/^device-preview-api-/, 'pending-');
  system.parentElement.hidden=true;
  system.parentElement.id='apk-version';
  const reset=button(fields,t('重置性能','Reset performance','성능 초기화'));
  // Keep the toolbar in place when either panel expands.
  const screenGroup=make(fields,'section');
  screenGroup.className='apk-screen-fields';
  const resources=make(fields,'section');
  resources.className='apk-performance';

  const resolution=make(screenGroup,'div');
  resolution.className='apk-resolution';
  const resolutionLabel=make(resolution,'span',t('分辨率 (px)','Resolution (px)','해상도 (px)'));
  resolutionLabel.id='apk-resolution-label';
  resolution.setAttribute('role','group');
  resolution.setAttribute('aria-labelledby',resolutionLabel.id);
  for (const [input,short] of [[width,t('宽','W','너비')],[height,t('高','H','높이')]]){
    const label=input.parentElement;
    input.setAttribute('aria-label',label.firstChild.textContent);
    label.firstChild.textContent=short;
    resolution.append(label);
    if(input===width)make(resolution,'span','×').setAttribute('aria-hidden','true');
  }
  screenGroup.append(dpi.parentElement,limitFps.parentElement);
  limitFps.parentElement.firstChild.textContent=t('系统刷新率上限','Refresh limit','시스템 주사율 상한');
  const rateHelp=make(screenGroup,'small');
  rateHelp.id='apk-rate-hint';
  rateHelp.className='sr';
  rateHelp.textContent=t('刷新率用于安卓系统。要限制投屏帧率，请到「显示」。','This rate applies to Android. Set preview FPS in Display.','Android 주사율입니다. 미리보기 FPS는 화면에서 설정하세요.');
  limitFps.setAttribute('aria-describedby',rateHelp.id);
  limitFps.title=rateHelp.textContent;
  const resetScreen=button(screenGroup,t('恢复屏幕默认值','Reset display','화면 초기화'));
  resetScreen.className='apk-reset-screen';
  resetScreen.title=resetScreen.textContent;
  resetScreen.setAttribute('aria-label',resetScreen.title);
  resetScreen.textContent=t('恢复默认','Reset','기본값');
  const undo=document.createElementNS('http://www.w3.org/2000/svg','svg');
  undo.setAttribute('viewBox','0 0 24 24');
  undo.setAttribute('class','glyph');
  undo.setAttribute('aria-hidden','true');
  const path=document.createElementNS(undo.namespaceURI,'path');
  path.setAttribute('d','M4 4v6h6M4 10a8 8 0 1 1 2 8');
  undo.append(path);
  resetScreen.prepend(undo);

  const perfHeader=make(resources,'header');
  make(perfHeader,'span',t('多屏共用模拟器资源','All screens share emulator resources','모든 화면이 에뮬레이터 자원을 공유합니다.'));
  perfHeader.append(reset);
  const tier=make(resources,'label',t('性能档位','Profile','성능 설정'));
  performanceMode.removeAttribute('aria-label');
  tier.append(performanceMode);
  const vulkanOff=toggle(t('禁用 Vulkan','Disable Vulkan','Vulkan 끄기'),false);
  vulkanOff.parentElement.className='apk-vulkan';
  for(const [key,name] of [['swiftshader','SwiftShader'],['lavapipe','Lavapipe'],['swangle','ANGLE + SwiftShader']])gpu.add(new Option(name,key));

  const softwareGroup=document.createElement('optgroup');
  softwareGroup.label=t('软件渲染 · CPU','Software · CPU','소프트웨어 · CPU');
  softwareGroup.append(...Array.from(gpu.options).slice(2));
  gpu.append(softwareGroup);
  const adapter=choice(t('Vulkan 显卡','Vulkan GPU','Vulkan GPU'),[['',t('系统选择','System default','시스템 기본값')]]);
  adapter.parentElement.className='apk-adapter';

  let checkedGpu=false,lookingUp=false;
  const adapterState=make(resources,'small');
  adapterState.id='apk-adapter-state';
  adapterState.setAttribute('role','status');
  gpu.parentElement.className='apk-gpu';
  async function loadAdapters(){
    if(checkedGpu||gpu.value!=='host'||vulkanOff.checked||session)return;
    checkedGpu=lookingUp=true;explainGpu();
    try{
      const response=await request({id:crypto.randomUUID(),abort:new AbortController()},'adapters');
      if(!response.ok)throw Error();
      for(const name of await response.json())adapter.add(new Option(name,name));
    }catch{checkedGpu=false}finally{lookingUp=false;explainGpu();if(!fields.hidden&&!resources.hidden)revealOptions(perfButton,fields)}
  }
  resources.append(...[cores,memory,gpu,adapter,vulkanOff].map(el=>el.parentElement));

  resources.insertBefore(adapterState,vulkanOff.parentElement);
  const scope=make(fields,'div');
  scope.className='apk-scope';
  const renderNote=make(scope,'span');
  function explainGpu(){
    const hints={
      auto:t('自动模式根据电脑配置选择渲染方式。','Chooses the renderer for this computer.','PC 환경에 따라 렌더러를 선택합니다.'),
      host:t('使用电脑显卡。若出现黑屏或花屏，请停止后改选软件兼容。','Uses the host GPU. If the screen is blank or distorted, stop and switch to Software.','PC GPU를 사용합니다. 화면이 깨지면 중지 후 소프트웨어로 전환하세요.'),
      software:t('使用 CPU 渲染以改善兼容性，可能增加处理器负担。','Uses the CPU for compatibility and may increase CPU load.','호환성을 위해 CPU를 사용하며 부하가 늘 수 있습니다.')
    };
    hints.swiftshader=t('使用 CPU 模拟 OpenGL ES 和 Vulkan。','CPU rendering for GLES and Vulkan.','CPU로 GLES와 Vulkan을 렌더링합니다.');
    hints.lavapipe=t('使用 Mesa 软件 Vulkan。OpenGL ES 由模拟器选择。','Mesa Vulkan on CPU. The emulator chooses GLES.','Mesa 소프트웨어 Vulkan을 사용합니다. GLES는 자동으로 선택합니다.');

    hints.swangle=t('请求 ANGLE 和 SwiftShader，实际渲染器取决于模拟器。','Requests ANGLE and SwiftShader. The emulator selects the available backend.','ANGLE과 SwiftShader를 요청합니다. 실제 렌더러는 에뮬레이터에 따라 다릅니다.');
    adapterState.hidden=gpu.value!=='host'||vulkanOff.checked||adapter.length>1;
    adapterState.textContent=adapterState.hidden?'':lookingUp?t('正在检测显卡…','Detecting GPUs…','그래픽 카드 확인 중…'):
      t('没有可单独选择的显卡，由系统分配。','No individual GPU available. Using system selection.','선택 가능한 그래픽 카드가 없어 시스템에서 지정합니다.');
    adapter.parentElement.hidden=gpu.value!=='host'||vulkanOff.checked||adapter.length<2;
    if(adapter.parentElement.hidden){adapter.value='';adapter.title=''}
    if(!adapter.parentElement.hidden)hints.host=t('选卡仅影响本次 Vulkan 偏好，可在「开发」中核对。','Vulkan preference for this launch. Check devices in Dev.','이번 실행의 Vulkan 설정입니다. 개발에서 확인하세요.');
    renderNote.textContent=hints[gpu.value]+(vulkanOff.checked?t(' 仅本次启动禁用 Vulkan。依赖它的应用可能无法运行。',' Vulkan is disabled for this launch. Apps requiring it may fail.',' 이번 실행에서 Vulkan이 꺼집니다. 필요한 앱은 실행되지 않을 수 있습니다.'):'');
  }

  adapter.onchange=()=>{adapter.title=adapter.selectedOptions[0]?.textContent||''};
  vulkanOff.onchange=()=>{explainGpu();void loadAdapters()};
  const qualityNote=make(pictureGroup,'small');
  qualityNote.textContent=t('自动模式在画面静止后恢复清晰度。节省资源限制投屏长边至 768 像素，不改变安卓布局。','Auto restores detail when still. Economy caps the long edge at 768 px without changing Android layout.','자동은 정지 시 화질을 복원합니다. 절약은 Android 레이아웃을 유지하며 긴 변을 768px로 제한합니다.');
  scope.setAttribute('role','status');
  fields.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.stopPropagation();expand(false);settings.scrollTop=0;(resources.hidden?more:perfButton).focus()}
  });
  const summary=make(settings,'div');
  summary.id='apk-summary';
  summary.append(bar,dimensions);
  const toolbar=make(settings,'div');
  toolbar.id='apk-toolbar';
  const comparison=make(toolbar,'div');
  comparison.className='apk-comparison';
  comparison.append(linked.parentElement);
  const display=make(toolbar,'div');
  display.className='apk-display';
  display.append(system.parentElement);
  const panelsMenu=make(toolbar,'div');
  panelsMenu.className='apk-actions';
  panelsMenu.append(more,perfButton,...viewButtons);
  for(const [trigger,short] of [[more,t('主屏','Screen','주 화면')],[perfButton,t('性能','CPU/GPU','성능')],[viewButtons[2],t('窗口','Window','창')]]){
    trigger.title=trigger.textContent;
    trigger.setAttribute('aria-label',trigger.title);
    trigger.textContent=short;
  }
  toolbar.append(pause.parentElement);
  // In a wrapped toolbar, keep the sync switch next to the catalog.
  const compact=matchMedia('(max-width:1120px)');
  function placeSwitches(){
    const focus=document.activeElement;
    if(compact.matches)toolbar.insertBefore(comparison,panelsMenu);
    else toolbar.prepend(comparison);
    if(compact.matches)toolbar.insertBefore(pause.parentElement,panelsMenu);
    else toolbar.append(pause.parentElement);
    if(comparison.contains(focus))focus.focus({preventScroll:true});
  }
  compact.addEventListener('change',placeSwitches);
  placeSwitches();
  settings.append(summary,specs,toolbar,locked,fields,viewPanel);
  const invalid=make(fields,'small');
  invalid.id='apk-profile-error';
  invalid.setAttribute('role','alert');
  screenGroup.append(invalid);
  for(const el of [width,height,dpi])el.setAttribute('aria-describedby',invalid.id);
  const controls=make(settings,'div');
  controls.id='apk-controls';
  summary.after(controls);
  controls.hidden=true;
  const actions={back:t('返回','Back','뒤로'),home:t('桌面','Home','홈'),recent:t('最近任务','Recents','최근 앱'),resume:t('回到应用','Open app','앱으로 복귀'),still:t('截图','Screenshot','스크린샷')};
  for (const [path,label] of Object.entries(actions)) {
    const control=button(controls,label);
    if(path==='back')control.title=t('也可右键点击安卓画面','Or right-click the Android screen','Android 화면을 마우스 오른쪽 버튼으로 클릭해도 됩니다.');
    control.onclick=()=>void action(path);
  }
  const custom=new Option(t('自定义','Custom','사용자 지정'),'custom');
  performanceMode.add(custom);
  let rotated=false,options;
  const getOptions=()=>({width:+width.value,height:+height.value,dpi:+dpi.value,cores:+cores.value,memoryMB:+memory.value,gpu:gpu.value});
  const mode=()=>performanceModes.has(performanceMode.value)?performanceMode.value:'light';
  function useHardware(p){
    cores.value=p.cores;
    memory.value=p.memoryMB;
    gpu.value=p.gpu;
    if(p.cores!==performanceModes.get(mode()).cores||p.memoryMB!==performanceModes.get(mode()).memoryMB)
      performanceMode.value='custom';
  }
  function applyScreen(p){
    width.value=p.width;
    height.value=p.height;
    dpi.value=p.dpi;
  }
  function updateSettings(force=false){
    showReferences();
    for(const el of [width,height,dpi])el.removeAttribute('aria-invalid');
    const o=getOptions();
    let p;
    try{p=androidProfile(screenId,mode(),o)}
    catch{
      invalid.textContent=t('宽高用 320–3200 的偶数，最多 450 万像素，长宽比不超过 3.5。DPI 为 120–640，短边至少 240 dp。','Use even dimensions 320–3200, up to 4.5 MP and 3.5:1. DPI 120–640, short side at least 240 dp.','너비와 높이는 320~3200 사이의 짝수여야 합니다. 최대 450만 픽셀, 가로세로비 3.5:1 이하, DPI 120~640, 짧은 변은 240dp 이상이어야 합니다.');
      const bad=[width,height,dpi].find(el=>!el.validity.valid);
      if(bad){
        bad.setAttribute('aria-invalid','true');
        invalid.textContent=bad===dpi?t('DPI 请输入 120 至 640 的整数。','Enter a whole DPI value from 120 to 640.','DPI는 120~640 사이의 정수여야 합니다.'):
          t('宽、高请输入 320 至 3200 之间的偶数。','Use even width and height values from 320 to 3200.','너비와 높이는 320~3200 사이의 짝수여야 합니다.');
      }
      viewOpen(false);
      dimensions.textContent=t('请检查屏幕参数','Check screen values','화면 설정을 확인하세요.');
      options=null;
      expand(true);
      return false;
    }
    invalid.textContent='';
    options=o;
    explainGpu();void loadAdapters();
    const native=screens.get(screenId);
    const turn=(p.width>p.height)!==(native.width>native.height);
    if(force||turn!==rotated){
      rotated=turn;
      attach();
    }
    const changed=p.width!==(turn?native.height:native.width)||p.height!==(turn?native.width:native.height)||p.dpi!==native.dpi;
    dimensions.textContent=(changed?t('自定义 · ','Custom · ','사용자 지정 · '):'')+p.width+' × '+p.height+' px · '+p.dpi+' dpi'+(limitFps.value==='60'?'':' · '+limitFps.value+' Hz')+(changed?' · '+p.dpWidth+' × '+p.dpHeight+' dp':'');
    try{localStorage.setItem('device-preview.android.v1',JSON.stringify({screen:screenId,mode:mode(),pause:pause.checked,options:o,linked:linked.checked,peers:peerIds,rotatedPeers:[...rotatedPeers],showRate:showRate.checked,askStop:askStop.checked,style:style.value,fixed:fixed.checked,follow:follow.checked,rememberLayout:keep.checked,maxRate:+maxRate.value,audio:sound.checked,quality:quality.value,autoMute:autoMute.checked,idleRate:+idleRate.value,avd:system.value,fps:+limitFps.value}))}catch{}
    return true;
  }
  function lockSettings(lock){
    lockCatalog(lock);
    for(const el of [sound,limitFps,system,performanceMode,resetScreen,width,height,dpi,cores,memory,gpu,adapter,vulkanOff,reset])el.disabled=lock;
    if(lock){expand(false);viewOpen(false)}
    locked.hidden=!lock;
    reset.hidden=resetScreen.hidden=lock;
    controls.hidden=true;
  }
  function selectScreen(id,editing=false){
    if(session||stopping||!screens.has(id))return false;
    if(editing){
      if(id===screenId)restorePreset();
      return updateSettings(true);
    }
    if(id===screenId){
      if(!peerIds.length)return false;
      id=peerIds.shift();
    }else{
      const index=peerIds.indexOf(id);
      if(index!==-1){peerIds.splice(index,1);rotatedPeers.delete(id)}
      else if(peerIds.length>=3){warnLimit();return false}
      else peerIds.push(id);
      return updateSettings(true);
    }
    screenId=id;
    restorePreset();
    if(rotatedPeers.delete(id))swapDimensions();
    return updateSettings(true);
  }
  for(const el of [linked,limitFps,askStop])el.onchange=()=>updateSettings();
  for(const el of [keep,follow,fixed,style,maxRate,idleRate,showRate,quality])el.onchange=()=>{
    viewSettings();updateSettings();
    if(el===idleRate)visibility();
    if(el===quality||el===maxRate)for(const p of panels.values())p.activatePeer?.();
  };
  performanceMode.onchange=()=>{
    if(performanceMode.value==='custom'){cores.focus()}
    else {useHardware({...performanceModes.get(mode()),gpu:gpu.value});updateSettings()}
  };
  function swapDimensions(){
    [width.value,height.value]=[height.value,width.value];
  }
  function rotateScreen(id){
    if(session||stopping||!panels.has(id))return;
    if(!options){updateSettings();return}
    if(id===screenId)swapDimensions();
    else if(!rotatedPeers.delete(id))rotatedPeers.add(id);
    updateSettings(true);
  }
  for(const el of [width,height,dpi])el.onchange=()=>updateSettings();
  gpu.onchange=()=>{updateSettings();revealOptions(perfButton,fields)};
  for(const el of [cores,memory])el.onchange=()=>{performanceMode.value='custom';updateSettings()};
  function restorePreset(){
    limitFps.value='60';
    applyScreen(androidProfile(screenId));
  }
  resetScreen.onclick=()=>{restorePreset();updateSettings()};
  reset.onclick=()=>{
    vulkanOff.checked=false;adapter.value='';adapter.title='';
    performanceMode.value='light';
    useHardware(androidProfile(screenId));updateSettings();
  };
  let initial;
  try{initial=androidProfile(screenId,mode(),saved?.options)}catch{initial=androidProfile(screenId,mode())}
  applyScreen(initial);
  useHardware(initial);
  updateSettings(true);
  viewSettings();
  settings.hidden=false;
  const background=()=>document.hidden && pause.checked;
  function visibility(){
    const s=session;
    if(!s)return;
    audioVisibility();
    if(background()||slowRate()||s.slow)s.media?.abort();
    s.slow=slowRate();
    clearTimeout(s.release);
    if(background())s.release=setTimeout(()=>{
      if(session!==s||!background())return;
      canvas.width=canvas.height=1;
      const p=panels.get(screenId);p.count=p.stamp=0;
    },15000);
    else s.wake?.();
    for(const p of panels.values())p.refreshPeer?.();

  }
  for(const name of ['focus','blur'])window.addEventListener(name,visibility);
  document.addEventListener('visibilitychange',visibility);
  pause.onchange=()=>{updateSettings();visibility()};
  function request(s,path,body,slot=0,signal,extra) {
    const peer=path==='peer',settled=path==='settled';
    if(peer||settled)path='still';
    return fetch('/android/'+path,{method:'POST',body,headers:{...extra,'X-Preview':'apk','X-Visible':document.hidden?'0':'1','X-Session':s.id,'X-Slot':String(slot),...(settled?{'X-Settled':'1'}:{}),'X-Link':linked.checked?'1':'0',...(path==='start'?{'X-Screen':screenId,'X-Performance':mode(),'X-Options':JSON.stringify({...options,peers:peerIds,rotatedPeers:[...rotatedPeers],customPeers:Object.fromEntries(peerIds.filter(k=>k.startsWith('custom')).map(k=>{
        const {width,height,dpi}=screens.get(k);
        return [k,{width,height,dpi}];
      })),fps:+limitFps.value,avd:system.value,adapter:adapter.value,keepActive:keepActive.checked,vulkanOff:vulkanOff.checked,adbRoot:elevated.checked,testNumber:phone.value.trim(),bridge:bridge.checked,audio:sound.checked})}:{})},
      signal:signal??(path==='stop'?undefined:(!peer&&(path==='video'||path==='still')?s.media.signal:s.abort.signal)),keepalive:path==='stop'});
  }
  const versionNames={29:'10',30:'11',31:'12',32:'12L',33:'13',34:'14',35:'15',36:'16',37:'17'};
  const guide=make(settings,'div');
  guide.id='apk-setup';
  guide.hidden=true;
  const why=make(guide,'span');
  why.setAttribute('role','status');
  const steps=make(guide,'a');
  steps.href='https://developer.android.com/studio/run/managing-avds?hl='+t('zh-cn','en','ko');
  steps.target='_blank';steps.rel='noopener noreferrer';
  const detect=button(guide,t('重新检测','Check again','다시 확인'));
  let available=[],installed=[],checking=false,failed=false;
  function showVersion(){
    devState();
    const option=system.selectedOptions[0];
    const missing=option?.dataset.api;
    guide.hidden=!missing;
    pick.disabled=checking||failed||!!missing;
    if(!missing){guide.hidden=!failed;return}
    const local=installed.includes(+missing);
    const name='device-preview-api-'+missing;
    const label='Android '+versionNames[missing]+' (API '+missing+')';
    why.textContent=label+' · '+(local?
      t('已找到本机镜像。','Local image found. ','로컬 이미지가 있습니다. '):
      t('在 Android Studio 的设备管理器中下载对应系统镜像。','Download the system image in Android Studio Device Manager. ','Android Studio 기기 관리자에서 시스템 이미지를 다운로드하세요. '))+
      t('在预览工具使用的 SDK 和虚拟设备目录中创建专用设备 '+name+'，然后重新检测。','Use the preview SDK and AVD directory to create '+name+', then check again.','미리보기 SDK와 AVD 폴더에 '+name+' 기기를 만든 후 다시 확인하세요.');
    steps.textContent=local?t('配置指南 ↗','Setup guide ↗','설정 안내 ↗'):t('下载指南 ↗','Download guide ↗','다운로드 안내 ↗');
  }
  async function detectVersions(){
    if(checking||session)return;
    checking=detect.disabled=system.disabled=pick.disabled=true;
    const previous=ready;
    try{
      const r=await request({id:crypto.randomUUID(),abort:new AbortController()},'engine');
      const engine=await r.text();
      failed=!r.ok;
      ready=r.ok?engine+' · ADB':errors.setup;
      if(status.textContent===previous||status.textContent===idle)status.textContent=ready;
      viewButtons[3].hidden=vulkanOff.parentElement.hidden=engine.includes('MuMu');
      if(engine.includes('MuMu'))return;
      archives=r.headers.get('X-Package-Archives')==='1';
      pick.title=archives?'APK / APKS / XAPK · ≤ 512 MiB':'APK · ≤ 512 MiB';
      if(archives){
        file.accept='.apk,.apks,.xapk';
        for(const browse of document.querySelectorAll('input[accept=".apk"]'))browse.accept=file.accept;

        dragHint.textContent=t('或拖放到画布','or drop on the canvas','또는 캔버스에 놓기');
        make(dragHint,'small','APK · APKS · XAPK');
        shortPick.textContent=t('安装','Add','설치');
        drop.lastChild.textContent=t('仅本机安装 · 最大 512 MiB','Local only · up to 512 MiB','로컬 설치 · 최대 512MiB');
        pick.firstChild.textContent=t('选择安装包','Choose package','설치 파일 선택');
        pick.setAttribute('aria-label',pick.firstChild.textContent);
      }
      hasBridge=r.headers.get('X-Bridge-Ready')==='1';
      available=JSON.parse(r.headers.get('X-Preview-Images')||'[]');
      installed=JSON.parse(r.headers.get('X-Installed-Apis')||'[]');
      system.replaceChildren();
      for(const {api,name} of available){
        system.add(new Option((versionNames[api]?versionNames[api]+' · ':'')+'API '+api,name));
      }
      const other=document.createElement('optgroup');
      other.label=t('其他版本','Other versions','다른 버전');
      for(const [api,label] of Object.entries(versionNames).reverse()){
        if(available.some(x=>x.api===+api))continue;
        const state=installed.includes(+api)?t('待配置','Set up','설정 필요'):t('待下载','Download','다운로드');
        const option=new Option(label+' · API '+api+' · '+state,'pending-'+api);
        option.dataset.api=api;
        other.append(option);
      }
      if(other.children.length)system.append(other);
      const desired=available.find(x=>x.name===preferredAvd||'pending-'+x.api===preferredAvd);
      if(desired)system.value=desired.name;
      else if([...system.options].some(o=>o.value===preferredAvd))system.value=preferredAvd;
      else if(!available.length)system.value='pending-'+(installed.filter(api=>versionNames[api]).sort((a,b)=>b-a)[0]??35);
      system.parentElement.hidden=false;
      updateSettings();
    }catch{failed=true;status.textContent=errors.setup;guide.hidden=false;why.textContent=errors.setup}
    finally{
      checking=detect.disabled=system.disabled=false;
      showVersion();
    }
  }
  fields.before(guide);
  detect.onclick=detectVersions;
  system.onchange=()=>{elevated.checked=bridge.checked=false;preferredAvd=system.value;showVersion();updateSettings()};
  detectVersions();
  async function end(message) {
    if(stopping)return;
    stopping=true;
    byId('web-mode').disabled=true;
    const s=session;
    session=null;
    if(s){
      keepActive.checked=elevated.checked=bridge.checked=vulkanOff.checked=false;adapter.value='';adapter.title='';explainGpu();phone.value='';checkPhone();report.textContent='';
      for(const el of [send,files,inspect])el.disabled=false;
      closeMic(s);s.speaker?.abort();
      if(s.player){
        s.player.pause();
        for(const track of s.player.srcObject?.getTracks()??[])track.stop();
        s.player.srcObject=null;
      }
      void s.context?.close().catch(()=>{});
    }
    audioNote.textContent='';soundUI();
    for(const p of panels.values()){
      p.drawn=false;p.landscape=undefined;p.meter.hidden=true;updateDirection(p);p.failed=false;p.count=0;p.stamp=0;
      p.canvas.hidden=true;p.canvas.width=1;p.canvas.height=1;
      p.change.hidden=true;p.change.title='';p.name='';
      p.note.hidden=!p.index;p.hint.textContent=waiting;p.retry.hidden=true;
    }
    alignActions();
    canvas.hidden=true;
    drop.hidden=false;
    stop.hidden=true;
    pick.disabled=true;
    if (s) {
      s.abort.abort();
      s.media?.abort();
      s.wake?.();
      clearInterval(s.meterTimer);clearInterval(s.timer);clearTimeout(s.catchup);clearTimeout(s.release);
      status.textContent=t('正在停止…','Stopping…','중지 중…');
      const result=await request(s,'stop').catch(()=>null);
      if(!result||(!result.ok&&result.status!==404))message=errors.shutdown;
    }
    settings.scrollTop=0;
    status.textContent=message || ready;
    status.classList.toggle('error',Boolean(message));
    showVersion();
    byId('web-mode').disabled=false;
    stopping=false;
    lockSettings(false);
  }
  const canStop=()=>!session||!askStop.checked||confirm(t('停止后本次安装和新数据将清除，继续吗？','Stop and discard session data?','세션 데이터를 삭제하고 중지할까요?'));
  stop.onclick=()=>{if(canStop())void end()};
  byId('web-mode').onclick=async()=>{if(!canStop())return;await end();location.assign(mainPreviewUrl())};
  addEventListener('pagehide',()=>{if(session) void end()});
  // A desktop file association only stages a file. Installation needs a separate click.
  const pending=make(settings,'div');pending.id='apk-pending';pending.hidden=true;
  summary.after(pending);
  let pendingFile=null;
  function clearPending(){
    if(!pendingFile)return;
    pendingFile=null;
    pending.replaceChildren();pending.hidden=true;drop.hidden=false;
  }
  const launchQueue=window.launchQueue;
  if(launchQueue?.setConsumer)launchQueue.setConsumer(params=>{
    if(!params.files?.length)return;
    if(session||stopping||pendingFile||params.files.length!==1||!/[.](apk|xapk|apks)$/i.test(params.files[0].name)){
      status.textContent=t('请结束当前操作后单独打开一个安装包。','Finish the current action and open one package.','현재 작업을 마친 뒤 설치 파일 한 개만 여세요.');
      return;
    }
    const handle=pendingFile=params.files[0];
    pending.hidden=false;drop.hidden=true;settings.scrollTop=0;
    const name=make(pending,'strong',handle.name);
    name.dir='auto';
    make(pending,'small',t('请确认来源可信，仅安装到测试模拟器。','Only open trusted files. Installs on the test emulator.','테스트 에뮬레이터에만 설치됩니다. 신뢰하는 파일만 여세요.'));
    const install=button(pending,t('安装并预览','Install & preview','설치 후 미리보기'));
    install.className='primary';
    const cancel=button(pending,t('取消','Cancel','취소'));
    cancel.onclick=()=>{clearPending();pick.focus()};
    install.onclick=async()=>{
      if(pick.disabled){if(!guide.hidden)detect.focus();return}
      install.disabled=true;
      try{
        const apk=await handle.getFile();
        if(handle!==pendingFile||session||stopping)return;
        if(!validateLaunch())return;
        clearPending();
        await start([apk]);
      }catch{
        if(pendingFile===handle)clearPending();
        if(!session)status.textContent=unreadable;
      }finally{install.disabled=pick.disabled}
    };
    const observer=new MutationObserver(()=>{
      if(pendingFile!==handle){observer.disconnect();return}
      install.disabled=pick.disabled;
    });
    install.disabled=pick.disabled;
    observer.observe(pick,{attributes:true,attributeFilter:['disabled']});
    observer.observe(pending,{childList:true});
  });

  function validateLaunch(){
    if(!updateSettings()){
      revealOptions(more,fields);
      (fields.querySelector('input[aria-invalid=true]')||width).focus();
      return false;
    }
    if(checkPhone())return true;
    viewOpen(viewButtons[3]);
    revealOptions(viewButtons[3],viewPanel);
    phone.focus();
    phoneError.scrollIntoView({block:'nearest'});
    return false;
  }
  pick.onclick=()=>{if(validateLaunch())file.click()};
  file.onchange=()=>{void start([...file.files]);file.value=''};
  document.addEventListener('dragover',e=>{
    if(e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      if(!session&&!pendingFile&&!pick.disabled) stage.classList.add('drop-active');
    }
  });
  document.addEventListener('dragleave',e=>{if(!e.relatedTarget)stage.classList.remove('drop-active')});
  document.addEventListener('drop',e=>{
    e.preventDefault();
    stage.classList.remove('drop-active');
    if(e.dataTransfer.files.length&&!pendingFile)void start([...e.dataTransfer.files]);
  });
  async function start(files) {
    if(session)return;
    if(pick.disabled){if(!guide.hidden)detect.focus();return}

    const issue=packageProblem(files);
    if(issue)return end(issue);
    if(!validateLaunch())return;
    const apk=files[0];
    let signature;
    try{signature=new Uint8Array(await apk.slice(0,4).arrayBuffer())}
    catch{if(!session&&!stopping)return end(unreadable);return}
    if(session||stopping||pick.disabled||!validateLaunch())return;
    if(signature.join()!=='80,75,3,4')return end(damaged);
    if(!window.isSecureContext)return end(errors.setup);
    const s=session={id:crypto.randomUUID(),abort:new AbortController()};
    if(sound.checked)void openAudio(s).catch(()=>{
      if(s===session){s.muted=true;soundUI();audioNote.textContent=audioError}
    });
    lockSettings(true);devState();soundUI();
    pick.disabled=true;
    stop.hidden=false;
    settings.scrollTop=0;
    status.classList.remove('error');
    status.textContent=t('正在检查安装包…','Checking package…','설치 파일 확인 중…');
    const phases={debug:t('正在核对调试权限…','Checking debugging privileges…','디버그 권한 확인 중…'),boot:t('正在启动模拟器…','Starting emulator…','에뮬레이터 시작 중…'),install:t('正在安装…','Installing…','설치 중…'),launch:t('正在启动应用…','Launching…','앱 시작 중…')};
    s.timer=setInterval(async()=>{
      try {
        const pulse=await request(s,'pulse');
        const phase=await pulse.text();
        const size=pulse.headers.get('X-Guest-Size');
        if(session===s&&size&&s.size!==size){
          const [w,h]=size.split('x').map(Number);
          s.size=size;
          if(s.orientation!=null&&(w>h)!==s.orientation){
            s.orientation=w>h;
            s.media?.abort();
          }
        }
        if(s===session && phases[phase])status.textContent=phases[phase];
      } catch {}
    },3000);
    try {
      const response=await request(s,'start',apk,0,undefined,{'X-Package-Format':packageType(apk.name)});
      if(!response.ok) throw Error(await response.text());
      const raw=await response.text();
      if(s!==session)return;
      let engine=peerIds.length?'Google Android Emulator':raw;
      if(peerIds.length){
        const result=JSON.parse(raw);
        if(result.renderer==='host')engine+=' · '+t('硬件渲染','Hardware rendering','하드웨어 렌더링');
        if(result.renderer==='software')engine+=' · '+(result.fallback?
          t('已回退到软件渲染','Software fallback','소프트웨어로 전환됨'):
          t('软件渲染','Software rendering','소프트웨어 렌더링'));
        validViews(result.valid);
        for(const p of panels.values()){
          p.change.title=p.name=apk.name;
          if(p.index)void peerStream(s,p);
        }
      }
      status.textContent=t('正在连接画面…','Connecting…','화면 연결 중…');
      s.meterTimer=setInterval(refreshMeters,1000);
      let last=0;
      const draw=(image,stillFrame=false)=>{
        if(s!==session||background())return;
        const w=image.displayWidth||image.width,h=image.displayHeight||image.height;
        // screenrecord keeps the orientation it had at startup. Only guest
        // dimensions and native stills may switch orientation, never old video.
        if(stillFrame)s.orientation=w>h;
        else if(s.orientation!==(w>h)){
          if(!s.media.signal.aborted){failures++;s.media.abort()}
          return;
        }
        if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h}
        ctx.drawImage(image,0,0);
        if(!last) {
          canvas.hidden=!!panels.get(screenId).failed;
          drop.hidden=true;
          controls.hidden=false;
          status.textContent=s.title=engine+' · '+apk.name;
          devState();soundUI();audioVisibility();
        }
        tick(panels.get(screenId));
        last=Date.now();
      };
      let failures=0, retryAt=0;
      const still=async()=>{
        const r=await request(s,'still');
        if(!r.ok)throw Error('stream');
        const img=await createImageBitmap(await r.blob());
        draw(img,true);
        img.close();
      };
      // H.264 can hold the final frame until the next animation. Fetch one
      // settled frame when an input ends on a static screen.
      s.settle=(delay=150)=>{
        clearTimeout(s.catchup);
        s.catchup=setTimeout(async()=>{
          if(session!==s||background())return;
          const stamp=last,media=s.media;
          if(!media||media.signal.aborted)return;
          if(Date.now()-stamp<100&&delay===150){s.settle(130);return}
          try{
            const r=await request(s,'settled');
            if(!r.ok)return;
            const image=await createImageBitmap(await r.blob());
            const rotatedNow=s.orientation!==(image.width>image.height);
            if(session===s&&media===s.media&&!media.signal.aborted&&!background()&&(rotatedNow||last===stamp)){
              if(rotatedNow)s.media.abort();
              draw(image,true);
            }
            image.close();
          }catch{}
        },delay);
      };
      while(session===s){
        if(background()){
          await new Promise(resolve=>{s.wake=resolve});
          s.wake=null;
          failures=0;retryAt=0;
          continue;
        }
        if(retryAt && Date.now()>=retryAt){failures=0;retryAt=0}
        const media=s.media=new AbortController();
        try {
          const cycle=Date.now();
          await still();
          if(slowRate()){
            await new Promise(r=>setTimeout(r,Math.max(10,1000/Math.min(slowRate(),+maxRate.value)-(Date.now()-cycle))));
            continue;
          }
          if(!window.VideoDecoder || failures>=2){
            if(!retryAt){
              retryAt=Date.now()+30000;
              status.textContent=engine+t(' · 低帧率预览 · ',' · Low frame rate · ',' · 저프레임 미리보기 · ')+apk.name;
            }
            await new Promise(r=>setTimeout(r,document.hidden?1800:320));
            continue;
          }
          const startTime=Date.now();
          try {
            status.textContent=engine+' · '+apk.name;
            await video(await request(s,'video'),draw,()=>+maxRate.value,media.signal);
            if(!media.signal.aborted)failures=Date.now()-startTime>5000?0:failures+1;
          } catch {if(!media.signal.aborted)failures++}
        } catch(e){if(!media.signal.aborted)throw e}
      }
    }catch(e){if(session===s)await end(errors[e.message]||errors.stream)}
  }
  let sending=false;
  const slotOf=canvas=>[screenId,...peerIds].findIndex(id=>panels.get(id)?.canvas===canvas);
  function activateSlot(i){
    if(i>0)panels.get(peerIds[i-1])?.activatePeer?.();
  }
  function refreshTargets(s,targets){
    if(session!==s)return;
    for(const i of targets)activateSlot(i);
    if(targets.includes(0))s.settle?.();
  }
  async function action(path,slot=active()){
    const s=session;
    if(!s||slot<0||controls.hidden||sending)return;
    sending=true;
    try{
      const res=await request(s,path,undefined,slot);
      if(!res.ok)throw Error('control');
      if(path!=='still'){
        const result=await res.text();
        if(s!==session)return;
        const data=result?JSON.parse(result):null;
        if(data?.valid)validViews(data.valid);
        refreshTargets(s,Array.isArray(data)?data:[slot]);
      }
      if(path==='still'){
        const data=await res.blob();
        if(session!==s)return;
        const a=document.createElement('a');
        a.href=URL.createObjectURL(data);
        a.download='android-'+Date.now()+'.png';
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      }
      if(session===s)status.textContent=s.title;
    }catch{
      if(session===s)status.textContent=t('操作未完成，请重试','Action failed. Try again.','작업을 완료하지 못했습니다. 다시 시도하세요.');
    }finally{sending=false}
  }
  function bindInput(canvas){
    canvas.oncontextmenu=e=>{e.preventDefault();void action('back',slotOf(canvas))};
    canvas.tabIndex=0;
    canvas.onkeydown=e=>{
      if(e.key==='Escape'&&!e.repeat){e.preventDefault();e.stopPropagation();void action('back',slotOf(canvas))}
    };
    let down;
    function point(e){
      const r=canvas.getBoundingClientRect(), scale=Math.min(r.width/canvas.width,r.height/canvas.height);
      return [(e.clientX-r.left-r.width/2)/scale/canvas.width+.5,(e.clientY-r.top-r.height/2)/scale/canvas.height+.5];
    }
    canvas.onpointerdown=e=>{
      if(e.button!==0)return;
      canvas.focus({preventScroll:true});
      canvas.setPointerCapture(e.pointerId);
      down=[...point(e),performance.now()];
    };
    canvas.onpointercancel=()=>down=null;
    canvas.onpointerup=e=>{
      if(!down||!session)return;
      const [x,y,time]=down;
      down=null;
      const p=[x,y,...point(e),performance.now()-time];
      if(p.slice(0,4).some(n=>!Number.isFinite(n)||n<0||n>1))return;
      const s=session;
      const slot=slotOf(canvas);
      if(slot<0)return;
      activateSlot(slot);
      void request(s,'touch',JSON.stringify(p),slot).then(async r=>{
        if(!r.ok)throw Error();
        const result=await r.text();
        refreshTargets(s,result?JSON.parse(result):[slot]);
      }).catch(()=>{if(s===session)status.textContent=errors.stream});
    };
  }
  bindInput(canvas);
  return {selectScreen,rotateScreen};
}

// Each packet holds one Annex B access unit. A new decoder starts on each recording.
async function video(response,draw,rate,signal){
  if(!response.ok)throw Error('stream');
  const reader=response.body.getReader();
  let failed=false;
  // Throttle presentation, never drop encoded reference pictures.
  let latest,scheduled,lastPaint=0;
  function paint(){
    scheduled=null;
    if(!latest)return;
    const frame=latest;latest=null;
    try{lastPaint=performance.now();draw(frame)}finally{frame.close()}
  }
  function present(frame){
    latest?.close();latest=frame;
    if(scheduled!=null)return;
    const remaining=1000/rate()-(performance.now()-lastPaint);
    if(remaining<=0)paint();
    else scheduled=setTimeout(paint,Math.ceil(remaining));
  }
  let resume;
  const unblock=()=>{resume?.();resume=null};
  const decoder=new VideoDecoder({output:present,error:()=>{failed=true;unblock();void reader.cancel()}});
  decoder.ondequeue=unblock;
  signal.addEventListener('abort',unblock,{once:true});
  let bytes=new Uint8Array(), timer;
  // A static Android screen can stop emitting frames. Refresh the still and
  // reconnect without treating a healthy, idle decoder as a codec error.
  function watchdog(){clearTimeout(timer);timer=setTimeout(()=>{if(resume){failed=true;unblock()}void reader.cancel()},8000)}
  try{
    watchdog();
    while(!failed){
      const {done,value}=await reader.read();
      if(done)break;
      const merged=new Uint8Array(bytes.length+value.length);
      merged.set(bytes);merged.set(value,bytes.length);bytes=merged;
      while(bytes.length>=5){
        const len=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0);
        if(bytes.length<5+len)break;
        const key=bytes[4]===1,data=bytes.subarray(5,5+len);
        if(decoder.state==='unconfigured'){
          if(!key)throw Error('stream');
          const profile=Array.from(data.slice(5,8),v=>v.toString(16).padStart(2,'0')).join('');
          decoder.configure({codec:'avc1.'+profile,optimizeForLatency:true});
        }
        while(decoder.decodeQueueSize>=5&&!failed&&!signal.aborted){
          await new Promise(resolve=>{resume=resolve});
        }
        if(signal.aborted)return;
        if(failed)throw Error('stream');
        decoder.decode(new EncodedVideoChunk({type:key?'key':'delta',timestamp:Math.round(performance.now()*1000),data}));
        watchdog();
        bytes=bytes.subarray(5+len);
      }
    }
    if(failed)throw Error('stream');
  }finally{
    signal.removeEventListener('abort',unblock);
    clearTimeout(timer);clearTimeout(scheduled);latest?.close();
    if(decoder.state!=='closed')decoder.close();
    await reader.cancel().catch(()=>{});
  }
}
