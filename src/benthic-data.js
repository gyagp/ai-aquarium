// Persistent log entries begin after the reef fish (72).
export const bottomEntries = [
  [
    'Tiger cowrie',
    'Cypraea tigris',
    '虎斑宝贝',
    'The living snail folds its mantle over the spotted shell, keeping it glossy.',
    '活体会用外套膜包裹带斑点的贝壳，让表面保持光泽。',
  ],
  [
    'Marbled cone',
    'Conus marmoreus',
    '大理石芋螺',
    'Look for white triangles on a dark cone. Living cone snails can inject venom and should never be handled.',
    '深色锥形外壳上有白色三角斑。活芋螺能注射毒液，切勿触碰。',
  ],
  [
    'Sunburst star turban',
    'Guildfordia triumphans',
    '胜利星螺',
    'Long radial spines grow along the outer edge of each whorl.',
    '每一圈螺层的外缘都向外伸出细长的放射状棘。',
  ],
  [
    'Nautilus shell',
    'Nautilus pompilius',
    '鹦鹉螺壳',
    'The animal occupies the outer chamber. Gas and liquid in older chambers help regulate buoyancy.',
    '鹦鹉螺生活在最外层的住室中，内部气室中的气体与液体帮助调节浮力。',
  ],
  [
    'Blue swimmer crab',
    'Portunus pelagicus',
    '蓝泳蟹',
    'Flattened hind legs work like paddles. Males have blue claws and pale markings on the shell.',
    '末对步足扁平如桨，雄蟹有蓝色螯足，背甲点缀浅色斑纹。',
  ],
  [
    'Japanese spider crab',
    'Macrocheira kaempferi',
    '日本蜘蛛蟹',
    'Very long jointed legs surround a compact, knobbly carapace. This crab usually inhabits deeper waters.',
    '长而分节的步足围绕着布满突起的背甲，这种蟹通常生活在较深的海域。',
  ],
  [
    'Red reef crab',
    'Carpilius convexus',
    '红礁蟹',
    'The smooth, domed carapace and thick pincers distinguish this nocturnal reef hunter.',
    '光滑隆起的背甲和粗壮的螯是这种夜行礁蟹的辨认特征。',
  ],
  [
    'Fiddler crab',
    'Gelasimus vocans',
    '招潮蟹',
    'A male waves one oversized claw to signal to other crabs. Its much smaller claw gathers food.',
    '雄蟹挥动一只巨螯向同类传递信号，另一只小螯用来觅食。',
  ],
  [
    'Ornate spiny lobster',
    'Panulirus ornatus',
    '锦绣龙虾',
    'Spiny lobsters lack the large front claws of clawed lobsters. Look for long, stout antennae, a spiny shell and banded legs.',
    '锦绣龙虾属于刺龙虾科，前足没有一对大螯。看它粗长的触角、带刺的头胸甲和步足上的环纹。',
  ],
  [
    'Skunk cleaner shrimp',
    'Lysmata amboinensis',
    '白背清洁虾',
    'A white stripe runs between two red bands. Long white antennae advertise its cleaning station to passing fish.',
    '背部的白线夹在两条红带中间，长长的白触须吸引鱼类前来接受清洁。',
  ],
  [
    'Banded coral shrimp',
    'Stenopus hispidus',
    '美人虾',
    'Red and white rings cover its body and long clawed arms. Pairs shelter together in reef crevices.',
    '身体和长螯臂上有红白相间的环纹，常成对躲在礁石缝隙里。',
  ],
  [
    'European lobster',
    'Homarus gammarus',
    '欧洲螯龙虾',
    'This clawed lobster has two large front claws. The thick one crushes shells and the slender one cuts. Its shell is usually dark blue.',
    '欧洲螯龙虾的第一对步足长成了大螯。粗厚的一只压碎贝壳，较细的一只负责切割。体色通常为深蓝色。',
  ],
  [
    'Blue sea star',
    'Linckia laevigata',
    '蓝指海星',
    'Its long cylindrical arms move on hundreds of tiny tube feet.',
    '细长的圆柱形腕靠腹面的许多管足缓慢移动。',
  ],
  [
    'Chocolate chip sea star',
    'Protoreaster nodosus',
    '角海星',
    'Dark, raised knobs protect the central disc and all five arms.',
    '深色锥形突起分布在中央体盘和五条腕上。',
  ],
  [
    'Pineapple sea cucumber',
    'Thelenota ananas',
    '梅花参',
    'Clusters of pointed projections give the body a pineapple-like texture.',
    '成簇的尖状肉刺让体表呈现菠萝般的纹理。',
  ],
  [
    'Leopard sea cucumber',
    'Bohadschia argus',
    '豹斑海参',
    'Eye-like spots cover its back. Feeding tentacles collect organic particles from the sand.',
    '背部布满眼状斑点，口部触手从沙中收集有机颗粒。',
  ],
]
export const bottomSites = [
  { name: 'Seashells', zone: 8, ids: [72, 73, 74, 75], guests: [74, 75] },
  { name: 'Crabs', zone: 9, ids: [76, 77, 78, 79], guests: [76, 78, 79] },
  { name: 'Shrimp and lobsters', zone: 10, ids: [80, 81, 82, 83], guests: [83] },
]
export const bottomSite = (zone) => bottomSites.find((s) => s.zone === zone)
export const bottomArea = (id, current) =>
  id >= 84
    ? current === 0 || bottomSite(current)
      ? current
      : 8
    : bottomSites.find((s) => s.ids.includes(id))?.zone
