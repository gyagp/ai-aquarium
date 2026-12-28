const storageKey = 'aquarium.language'
let language = 'en'
try {
  if (localStorage.getItem(storageKey) === 'zh-CN') language = 'zh-CN'
} catch {}

const zh = {
  'La Digue': '拉迪格岛',
  Seychelles: '塞舌尔',
  'Seashells, stars and sea cucumbers': '贝壳、海星与海参',
  'Suruga Bay': '骏河湾',
  Japan: '日本',
  'Spider crabs and reef crabs': '蜘蛛蟹与礁蟹',
  'Andaman Islands': '安达曼群岛',
  India: '印度',
  'Cleaner shrimp and spiny lobsters': '清洁虾与龙虾',
  Seashells: '贝壳',
  Crabs: '蟹类',
  'Shrimp and lobsters': '虾与龙虾',
  'Sea stars and cucumbers': '海星与海参',
  '4 species': '4 种',
  'Aquarium · Ocean Explorer': 'Aquarium · 海底漫游',
  'Interactive underwater world': '三维水族馆',
  'Map (M)': '海图 (M)',
  Map: '海图',
  'Dive light (F)': '潜水灯 (F)',
  'Dive log (J)': '潜水日志 (J)',
  'Enable sound': '开启声音',
  'Mute sound': '关闭声音',
  'Dive settings': '潜水设置',
  Renderer: '渲染器',
  'Show FPS': '显示帧率 (FPS)',
  'WebGPU unavailable · Using WebGL 2': 'WebGPU 不可用，已切换到 WebGL 2',
  'Full screen': '全屏',
  'Exit full screen': '退出全屏',
  'Enter VR': '进入 VR',
  'Previous region (Page Up)': '上一海域 (Page Up)',
  'Next region (Page Down)': '下一海域 (Page Down)',
  Swim: '潜游',
  Controls: '操控',
  'Swim controls (V)': '潜游控制 (V)',
  'Swim controls': '潜游控制',
  'Push to swim, pull to reverse, move sideways to turn': '前推前进，后拉倒游，左右转向',
  Forward: '前进',
  Reverse: '倒游',
  Ascend: '上浮',
  Descend: '下潜',
  'Speed limit': '速度上限',
  'Slow down': '减速',
  'Speed up': '加速',
  Idle: '静止',
  Turning: '转向',
  Sideways: '横移',
  'Gamepad.': '游戏手柄。',
  'Steer and swim with the left stick. Use the right stick for depth and the triggers to drive forward or reverse.':
    '左摇杆控制前后和转向，右摇杆控制升降。右扳机前进，左扳机倒游。',
  'Ascend (E)': '上浮 (E)',
  'Descend (Q)': '下潜 (Q)',
  'Cruise (C)': '自动巡游 (C)',
  Cruise: '自动巡游',
  'Stop cruise': '停止巡游',
  'Swim speed': '潜游速度',
  'Cruise on': '已开启自动巡游',
  'Cruise off': '已停止自动巡游',
  Identify: '识别',
  Photo: '拍照',
  'Hide controls (H)': '隐藏界面 (H)',
  'Dive guide': '操作指南',
  Close: '关闭',
  Language: '语言',
  'Mask outline': '面镜边缘',
  'Breathing motion': '呼吸起伏',
  'Fish density': '鱼群密度',
  'Light intensity': '光照强度',
  Visibility: '能见度',
  'Time scale': '时间流速',
  Quality: '画质',
  Performance: '流畅',
  High: '高清',
  Ultra: '超清',
  'Reset defaults': '恢复默认',
  Follow: '跟随观察',
  'Stop following': '结束跟随',
  'Look closer': '靠近观察',
  'Next jellyfish': '下一种水母',
  'OCEAN ATLAS': '全球海图',
  'Choose a dive site': '选择潜点',
  'Approximate locations · Simulated dives with guest species from other waters · Map by Natural Earth':
    '位置为近似坐标 · 模拟潜点包含其他海域的展示物种 · 地图来自 Natural Earth',
  'FIELD GUIDE': '海洋图鉴',
  'Dive log': '潜水日志',
  'Images, scans and credits': '影像、扫描与素材来源',
  'Underwater photograph': '海底照片',
  'Save 4K photo': '保存 4K 照片',
  'Descending into the reef': '正在潜入海底',
  'Unable to load the reef. Check your connection and browser hardware acceleration.':
    '无法加载海底场景，请检查网络与浏览器硬件加速设置。',
  'Retry with WebGL 2': '使用 WebGL 2 重试',
  'Swim.': '潜游。',
  'Drag or hold the arrow keys to look around. Hold the screen to swim forward or use WASD. Hold E to surface and Q to dive. Scroll or pinch to zoom. Double-click or press R to return.':
    '拖动或按住方向键转动视角。按住画面向前游，也可以使用 WASD。按住 E 浮出水面，按 Q 下潜。滚轮或双指缩放。双击或按 R 返回起点。',
  'Controls.': '操控。',
  'Press V for the remote. Push forward, pull back to reverse or steer left and right. Push farther to swim faster. Release to stop. W and S swim forward and backward. Use + or − for speed and C for cruise. Hold Shift to sprint.':
    '按 V 打开遥控器。方向摇杆前推前进，后拉倒游，左右转向。推得越远游得越快，松手停下。W 前进，S 倒游，+ 或 − 调速，C 开关巡游，按住 Shift 冲刺。',
  'Identify.': '识别。',
  'Select a creature or reef feature to learn about it. Drag or use the arrow keys to orbit jellyfish, mantas, sharks, whales and seafloor exhibits.':
    '点选生物或海床物件查看介绍。观察水母、蝠鲼、鲨鱼、鲸类和海床专场时，可拖动或使用方向键环绕观察。',
  'Explore.': '探索。',
  'M opens the map. Open the dive log with J to swim with a group or follow one species. Use Page Up and Page Down to switch regions. Depth and distance are simulated.':
    '按 M 打开海图，按 J 打开潜水日志，进入同类群游或跟随某个物种，用 Page Up 和 Page Down 切换海域。深度和距离为模拟值。',
  'F toggles the light. Space pauses or resumes motion. H hides the controls. Tap to bring them back.':
    '按 F 开关潜水灯，空格暂停或继续。按 H 隐藏界面，轻触恢复。',
  'VR.': '虚拟现实。',
  'Push the left stick to swim and pull back to reverse. Move the right stick up or down for depth, left or right for speed. The left trigger toggles the light. The right trigger scatters nearby fish. Open the map with the left grip, then point and pull the right trigger. The right grip advances to the next region.':
    '左摇杆前推前进、后拉倒游。右摇杆上下调节深度、左右调速。左扳机开关潜水灯，右扳机惊散附近的鱼群。左握把开关海图，右手指向潜点并扣动扳机进入。右握把切换到下一海域。',
  'Tap or press H to restore controls': '轻触画面或按 H 恢复界面',
  'Hold to swim · Drag to look around': '按住向前潜游 · 拖动转向',
  'Select a creature, coral or seafloor feature': '点选生物、珊瑚或海床物件',
  'Full screen is unavailable in this browser.': '当前浏览器无法切换全屏。',
  Paused: '时间已暂停',
  Resumed: '继续漫游',
  'Whale Shark Run': '鲸鲨航道',
  'Shell Bank': '贝壳沙洲',
  'Coral Garden': '珊瑚花园',
  'Amphora Ruins': '陶罐遗迹',
  'Shipwreck Cove': '沉船锚地',
  'The Cliffs': '海峡峭壁',
  'Jellyfish Drift': '水母浮游层',
  Sharks: '鲨鱼',
  Whales: '鲸类',
  Jellyfish: '水母',
  'Turtles and rays': '海龟与蝠鲼',
  'Group dives': '同类群游',
  'Dive sites': '潜点',
  'Return to dive site': '返回潜点',
  'Next species': '下一种',
  '5 species': '5 种',
  '6 species': '6 种',
  '8 species': '8 种',
  Clownfish: '小丑鱼',
  Butterflyfish: '蝶鱼',
  Angelfish: '神仙鱼',
  Surgeonfish: '刺尾鱼',
  'Jacks and reef fish': '鲹鱼与礁鱼',
  'Coral collection': '珊瑚馆藏',
  'Seafloor life and shells': '海床生物与贝壳',
  'Artifacts and geology': '遗迹与地貌',
  Observed: '已观察',
  'Select a site or follow a subject.': '选择潜点，或点选目标跟随观察。',
  'Ningaloo Reef': '宁格鲁礁',
  'Western Australia': '澳大利亚西部',
  'Whale sharks and coral gardens': '鲸鲨与珊瑚花园',
  'Socorro Island': '索科罗岛',
  Mexico: '墨西哥',
  'Giant mantas and rocky cliffs': '巨型蝠鲼与海底峭壁',
  'Monterey Bay': '蒙特雷湾',
  'California, USA': '美国加利福尼亚州',
  'Kelp forests and eight jellyfish species': '海带林与八种水母',
  Bimini: '比米尼群岛',
  'The Bahamas': '巴哈马',
  'Hammerheads and tiger sharks': '大双髻鲨与虎鲨',
  Kaikōura: '凯库拉',
  'New Zealand': '新西兰',
  'Sperm whales, humpbacks and orcas': '抹香鲸、座头鲸与虎鲸',
  Mākena: '玛凯纳',
  'Maui, Hawaiʻi': '夏威夷毛伊岛',
  'Green turtles over the reef': '珊瑚礁上的绿海龟群',
  'Ras Mohammed': '穆罕默德角',
  Egypt: '埃及',
  'Butterflyfish and angelfish': '红海蝶鱼与神仙鱼',
  Sipadan: '诗巴丹岛',
  Malaysia: '马来西亚',
  'Swirling schools of bigeye trevally': '旋转的鲹鱼群',
  'Dive map': '海图',
  'Point and pull the right trigger to dive   ·   Left grip to close':
    '右手指向海域并扣动扳机进入   ·   左握把关闭',
  'WebXR requires a secure connection. Open this page over HTTPS in your headset browser.':
    'WebXR 需要安全连接。请在头显浏览器中通过 HTTPS 打开页面。',
  'No VR headset detected. Connect a WebXR headset or open this page over HTTPS in its browser.':
    '未检测到 VR 头显。请连接支持 WebXR 的头显，或在头显浏览器中通过 HTTPS 打开页面。',
  'Could not start VR. Check the headset connection, browser permissions and WebXR support.':
    '未能进入 VR。请检查头显连接、浏览器权限和 WebXR 支持。',
  'Guest species': '跨海域展示',
  'Dive boundary reached · Turn to continue': '已到潜区边界，请转向后继续',
}
export const tr = (key) => (language === 'zh-CN' ? (zh[key] ?? key) : key)
export const isChinese = () => language === 'zh-CN'

// Capture the static copy before icons, dynamic controls and maps are built.
// Keep the English source for reversible updates without replacing DOM nodes.
const bindings = []
const normalize = (text) => text.trim().replace(/\s+/g, ' ')
function capture(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    const key = normalize(node.nodeValue)
    if (!Object.hasOwn(zh, key)) continue
    const original = node.nodeValue
    bindings.push(() => (node.nodeValue = original.replace(original.trim(), tr(key))))
  }
  for (const node of root.querySelectorAll('[title],[aria-label],[alt]')) {
    for (const attr of ['title', 'aria-label', 'alt']) {
      const value = node.getAttribute(attr)
      if (value && Object.hasOwn(zh, value)) bindings.push(() => node.setAttribute(attr, tr(value)))
    }
  }
}
capture(document)
export function setLanguage(value) {
  language = value === 'zh-CN' ? 'zh-CN' : 'en'
  try {
    localStorage.setItem(storageKey, language)
  } catch {}
  renderText()
}
function renderText() {
  document.documentElement.lang = language
  document.getElementById('language').value = language
  for (const apply of bindings) apply()
}
renderText()
