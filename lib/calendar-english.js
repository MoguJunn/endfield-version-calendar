import { archiveSummary } from './archive-english.js';

// Use the site's title when available. The offline catalog follows GRYPHLINE
// update notes, with community translations for unpublished English names.
const versions = {
  零号委托: 'Zeroth Directive', '新潮起，故渊离': 'Old Deep Water Dies, by Rising Tide It is Denied',
  春晓时: 'At the Wake of Spring', 寻遗散记: 'Sketches of Lost Heirlooms', 向渊行: 'Homecoming',
  雪凇幽梦: 'Dreamscape of Wind and Snow', 丹青渡: 'Sanctuary of Ink',
  穿越甚大蘑境与你相逢: "Meeting You in the World o'Shrooms", 苍白的终结者: "The Pallid's End",
  'M3与Maze（白日梦）': 'M3 and Maze (Daydream)',
};

export function englishVersionName(version) {
  return version.sourceMeta?.nameEn || versions[version.title] || version.title || 'Untitled version';
}

// Key by the base name so that promoted preview banners retain their translation.
const banners = {
  启程寻访: ['New Horizons Headhunting'], 基础寻访: ['Basic Headhunting'],
  熔火灼痕: ['Scars of the Forge', 'Laevatain'], 熔铸申领: ['Smelting Forge Issue', 'Forgeborn Scathe'],
  迅行申领: ['Express Delivery Issue', 'Delivery Guaranteed'], 轻飘飘的信使: ['The Floaty Messenger', 'Gilberta'],
  绘涂申领: ['Graffiti Issue', 'Artzy Tyrannical'], 热烈色彩: ['Hues of Passion', 'Yvonne'],
  新芽申领: ['Budding Anew Issue', "Brigand's Calling"], 河流的女儿: ["River's Daughter", 'Tangtang'],
  绯珀申领: ['Scarlet Pearl Issue', 'Lupine Scarlet'], 狼珀: ['Wolf Pearl', 'Rossi'],
  '春雷动，万物生': ['Thunder of Renewal', 'Zhuang Fangyi'], 行舟申领: ['Drifting Raft Issue', 'Lone Barge'],
  熔灼申领: ['Smelting Fire Issue', 'Forgeborn Scathe'], 疾行申领: ['Swift Walker Issue', 'Delivery Guaranteed'],
  辉光庆典: ['Fest of Brilliance'], 拳出无悔: ['Fists of No Regrets', 'Mi Fu'], 绛结申领: ['Scarlet Knot Issue', 'Amaranthine Tassel'],
  染赤申领: ['Crimson Hued Issue', 'Blessing of Lustrous Carmine'], 逐罪者: ['Expunger of Sin', 'Camille'],
  军列申领: ['Military Grade Issue', 'Type 42: Solemn Phalanx'], 临渊望北: ['North Yearns the Rift Vigile', 'Arcane'],
  明曜申领: ['Bedazzled Issue', 'Bedazzling Night Debut'], 晨星于此闪耀: ['Good Morning from Your Dawnstar', 'Liino'],
  冬猎: ['Winter Hunt', 'Typhoeus'], 幽寒申领: ['Deep Cold Issue', 'Umbra of Frigid Eventide'],
  点绘申领: ['Tag Artist Issue', 'Artzy Tyrannical'], 绚丽异彩: ['Resplendent Spectrum', 'Yvonne'],
  篆玉申领: ['Seal of Jade Issue', 'Jade Vessel'], 万物更新: ['Rejuvenation', 'Si'],
  祖泉的新流: ['Ancestral Spring Flows Anew', 'Tangtang'], 细枝申领: ['Tender Sprig Issue', "Brigand's Calling"],
  烟火邀星河: ['The Hearth Fire Beckons the Starry Flow', 'Argent Flow'], 月映申领: ['Moongleam Issue', 'Lunar Calling'],
  飘行申领: ['Floaty Traveler Issue', 'Delivery Guaranteed'], 恣游申领: ['Casual Roamer Issue', 'Sweet Deal'],
  '锻砧、行囊与蜜糖': ["Anvil, Backpack, Plus A Pot o'Honey", 'Kay'], 致每一个飘游之愿: ['To Every Wish Adrift', 'Gilberta'],
  赤獠申领: ['Scarlet Claws Issue', 'Lupine Scarlet'], 绯红瑰宝: ['Precious Scarlet', 'Rossi'],
  罗德岛的血脉: ['Blood of Rhodes Island', 'Warfarin'], 引航申领: ['Navigator Issue', 'Sanguine Meridian'],
  金绒花的传唱: ['Sing the Goldtassels', 'Namtch'], 枝上青霆: ['Azure Thunder on the Bough', 'Zhuang Fangyi'],
  行霆申领: ['Rolling Thunder Issue', 'Lone Barge'], 粲然申领: ['Brilliance Issue', 'Shocking Arc'],
  远途申领: ['Far Expedition Issue', 'Never Rest'], 雷鸣申领: ['Thunderous Peal Issue', 'Thunderberge'],
  坚冰申领: ['Solid Ice Issue', 'Khravengger'], 星声申领: ['Cosmic Voice Issue', 'Dreams of the Starry Beach'],
  崇山申领: ['Rising Mount Issue', 'Mountain Bearer'],
};

const titles = {
  'launch-awakening-signin': 'Awakening Sign-In', 'launch-authority-rewards': 'Authority Level Rewards',
  'launch-set-out': 'New Horizons', 'launch-etching': 'Etchspace Salvage', 'launch-lone-wolf': 'Lone Wolf · Wulfgard',
  'launch-burning-memory': 'Burning Embers of Memory · Laevatain', 'launch-yvonne-story': 'Love, Scream, and Prototype · Yvonne',
  'launch-gilberta-story': "The Messenger's Letter · Gilberta", 'launch-laevatain-signin': 'Embers of Fire Sign-In',
  'launch-laevatain-trial': 'Laevatain Combat Drills', 'launch-gilberta-signin': 'Nimble Messenger Sign-In',
  'launch-gilberta-trial': 'Gilberta Combat Drills', 'launch-yvonne-signin': 'Splash of Color Sign-In',
  'launch-yvonne-trial': 'Yvonne Combat Drills', 'launch-carly-valley': "Carly's Fairytale of the Valley",
  'launch-smoke-wuling': 'Mists of Wuling', 'launch-lunar-greetings': 'Lunar New Year Celebration',
  'launch-monument-outcasts': 'Umbral Monument · Outcasts of the Land', 'launch-monument-old-wound': 'Old Wounds Challenge',
  'launch-monument-inorganic': 'Umbral Monument · Inorganic Constructs', 'launch-monument-old-wound-update': 'Old Wounds Update',
  'launch-secret-realm': 'Delver of the Cryptic', 'launch-sanity-discount': 'Reduced Sanity Costs',
  'launch-next-version-warmup': 'Rising Ripples Sign-In', 'tide-qingbo-region': 'Wuling · Qingbo Stockade',
  'tide-beginner-headhunt-gift': "Beginner's Chartered Tribute", 'tide-tangtang-signin': 'Gently Flows Qingbo Sign-In',
  'tide-tangtang-trial': 'Tangtang Combat Drills', 'tide-silent-spring': 'Quietly Flows the Spring',
  'tide-etching-zone-4': 'Etchspace Salvage · Aberrant Zone 4', 'tide-workers-festival': 'Supply · Exploration Day',
  'tide-sanity-discount-first': 'Reduced Sanity Costs I', 'tide-sanity-discount-second': 'Reduced Sanity Costs II',
  'tide-monument-scars': 'Umbral Monument · Burning Scars', 'tide-monument-scorch': 'Scorch Marks Challenge',
  'tide-rossi-signin': 'Pearl of the Pack Sign-In', 'tide-rossi-trial': 'Rossi Combat Drills', 'tide-red-knight': 'The Red Knight · Rossi',
  'tide-secret-caverns': 'Delver of the Cryptic · Grotto Survey', 'tide-cleaning': 'Cleanse and Rinse',
  'tide-hare-adventure': 'Long-Eared Adventure', 'tide-survival-training': 'Survival Training', 'tide-next-version-warmup': 'Tides of Wuling Sign-In',
  'spring-first-dam': 'Wuling · Marker Stone', 'spring-test-area': 'Wuling · Test Site',
  'spring-daily-login-gift': 'Pristine Monthly Pass Tribute', 'spring-operator-development': 'Operator Progression Booster',
  'spring-thunder-signin': 'Blitz of Verdance Sign-In', 'spring-zhuang-trial': 'Zhuang Fangyi Combat Drills',
  'spring-sea-intro': 'Subduer of the Blighted Sea', 'spring-etching-zones-5-6': 'Etchspace Salvage · Aberrant Zones 5 & 6',
  'spring-star-photo': 'Snapshot: Etchings of Our Cosmic Dreams', 'spring-star-signin': 'Etchings of Our Cosmic Dreams Sign-In',
  'spring-rescue-production': 'AIC Support · Palm-Top Savior', 'spring-rescue-exchange': 'Palm-Top Savior Exchange',
  'spring-party-pastry': 'Celebration Feast', 'spring-party-gifts': 'Celebration Gathering',
  'spring-monument-turbid': 'Umbral Monument · Turbidity Manifest', 'spring-monument-rewards': 'Turbid Flow Challenge',
  'spring-radiant-signin': 'Shimmering Moment Sign-In', 'spring-wuling-chef': 'Supply · Wuling Super Chef',
  'spring-soil-intro': 'Curious Use of Xiranite', 'spring-next-version-warmup': 'Seeking Wonders Sign-In',
  'heirloom-sword-valley': 'Wuling · Sword Vault Dale', 'heirloom-sword-intro': 'Search for Sword Vault Dale',
  'heirloom-mifu-story': 'A Fistful of Reflections · Mi Fu', 'heirloom-mifu-signin': 'One with Her Fists Sign-In',
  'heirloom-mifu-trial': 'Mi Fu Combat Drills', 'heirloom-crisis-preparation': 'Contingency Readiness',
  'heirloom-sword-trials': 'Trial of Swordmancy', 'heirloom-sword-scoring': 'Swordmancy Scoring Challenge',
  'heirloom-crisis-contract': 'Contingency Contract · Re-Ignition', 'heirloom-crisis-shop': 'Secret Sanctuary · Re-Ignition Exchange',
  'heirloom-crisis-update': 'Re-Ignition Update', 'heirloom-camille-story': 'Danse Macabre · Camille',
  'heirloom-camille-signin': "Peacekeeper's Nocturne Sign-In", 'heirloom-camille-trial': 'Camille Combat Drills',
  'heirloom-carly-wuling': "Carly's Fairytale of Wuling", 'heirloom-monument-silence': 'Umbral Monument · Contention of Deathly Silences',
  'heirloom-monument-rewards': 'Voices of Wrath Challenge', 'heirloom-next-version-warmup': 'Northbound Sign-In',
  'war-echo-1': 'Echoes of War · Season of Recalling', 'war-echo-2': 'Echoes of War · Season of Delirating',
  'meteor-story': 'Like a Star Streaking Through the Boundaries · Liino', 'monument-birds': 'Umbral Monument · Howlers of the Crag',
  'monument-beast': 'Howlers Challenge', 'secret-realm': 'Delver of the Cryptic · Artful Realm of Six Cardinals',
  'secret-realm-update': 'Delver of the Cryptic Update', 'companion-gift': 'Tribute of Companionship', 'fortune': 'Fortune Connect-and-Win',
  'northland': 'Gaze Towards the Northern Exclusion', 'homecoming-yinglong-pass': 'Wuling · Yinglung Pass',
  'homecoming-north-restricted-zone': 'Wuling · Northern Exclusion', 'homecoming-industry-gas': 'Wuling Industry · Gas',
  'homecoming-unlock-wuling': 'Main Mission Early Unlock · Wuling', 'homecoming-jie-signin': 'Gaze North to the Rift Sign-In',
  'homecoming-jie-trial': 'Arcane Combat Drills', 'homecoming-lino-signin': 'Bedazzling Dawnstar Sign-In',
  'homecoming-lino-trial': 'Liino Combat Drills', 'burning-arena': 'HEAT RAGE! MEGA ARENA!', 'roots': 'The Rooted Realm',
  'roots-update': 'The Rooted Realm Update', 'next-version-warmup': 'Snow Over Deep Woods Sign-In',
  'winter-forest-story': 'A Winter Dream Fogged Deep in the Woods · Typhoeus', 'winter-pine-region': 'Wuling · Snowy Forest',
  'winter-suiming-region': 'Wuling · Suiming', 'winter-tephros-signin': 'Sharpened Arrows Sign-In',
  'winter-tephros-trial': 'Typhoeus Combat Drills', 'tephros-shooting-range': "Typhoeus's Shooting Range", 'bow-trial': 'Trial of the Bow',
  'war-echo-virtual': 'Echoes of War · Season of Virtuality', 'war-echo-illusion': 'Echoes of War · Season of Illusion',
  'monument-winter': 'Umbral Monument · Marked by Dark Shadows', 'monument-engraving': 'Etched Shadows Challenge',
  'snowfall-forest': 'Snow Over Deep Woods', 'old-city-bells': 'Echoing Bell of an Old City',
  'bubble-support': 'AIC Support · Chubby Lung Attacks', 'bubble-support-exchange': 'Chubby Lung Attacks Exchange',
  'great-feline': 'Purry Big Feline! RAWR!', 'autumn-signin': 'Ridgeline Flows of Autumn Sign-In',
  'runners-meet': "Runners' Steeplechase", 'mountain-fusion': 'OrbiPom! MERGE!', 'winter-next-version-warmup': 'Ink Unveiled Sign-In',
  'danqing-homecoming-story': 'Return to the Wild · Argent Flow', 'danqing-painted-region': "Wuling · Si's Painting",
  'danqing-si-signin': "Spirit's Restoration Sign-In", 'danqing-si-trial': 'Si Combat Drills',
  'danqing-minghe-signin': 'The Stars Are With Me Sign-In', 'danqing-minghe-trial': 'Argent Flow Combat Drills',
  'war-echo-reverie': 'Echoes of War · Season of Phantasia', 'war-echo-fervor': 'Echoes of War · Season of Fervor',
  'danqing-inn': 'Yuanyuan Inn', 'danqing-inn-update': 'Yuanyuan Inn Update', 'danqing-firework-bonds': "Yuanyuan's Blazing Stoves",
  'monument-forest-whispers': 'Umbral Monument · Murmurs of the Deep Forest', 'monument-demonic-forest': 'Nightmare Forest Challenge',
  'secret-realm-painting': 'Delver of the Cryptic · Fade Beyond the Painting', 'secret-realm-painting-update': 'Fade Beyond the Painting Update',
  'danqing-ink-colors': 'All the Inky Hues', 'danqing-carly-fairytale': "Carly's Verdant Anthology",
  'danqing-crisis-contract': 'Contingency Contract · Indigo', 'danqing-crisis-update': 'Contingency Contract Update',
  'danqing-crisis-shop': 'Secret Sanctuary · Indigo Exchange', 'danqing-hundred-boats': 'Arena of Games',
  'danqing-hundred-boats-update': 'Arena of Games Update', 'danqing-new-soul-film': 'New Era for the Myriad Souls',
  'danqing-crisis-preparation': 'Contingency Readiness', 'danqing-next-version-warmup': 'Shroom Cluster Sign-In',
  'mushroom-story': 'I Dream of Honey Waffles · Kay', 'mushroom-old-dam': 'Wuling · Old Dam',
  'mushroom-ceobe-signin': 'Roaming Wilderpaw Sign-In', 'mushroom-ceobe-trial': 'Kay Combat Drills',
  'mushroom-rebuild': 'Exclusion Zone Rebuilding', 'mushroom-array-construction': 'Array Building · Mend the Old Gash',
  'mushroom-marcher-gift': "Workers' Guards: Roll Call", 'mushroom-lucky-turnip': "Lucky Carrot's Games of Wonder",
  'mushroom-monument-atrocity': 'Monumental Revelation · Tyranny', 'mushroom-monument-series': 'Umbral Monument · Despot Weaponized',
  'mushroom-fungi-intro': 'Caps! Shrooms! FUNGI!', 'mushroom-competition': 'RISE! MEGA ARENA!',
  'mushroom-gift-sorting': "Endmin! Let's Sort the Prezzies!", 'mushroom-puzzle-special': 'Delver of the Cryptic · Esoteric Mycology',
  'mushroom-war-echo': 'Echoes of War · Season of Scattering', 'mushroom-war-echo-alert': 'Echoes of War · Season of Wariness',
  'mushroom-next-version-warmup': 'Pallid Stirrings Sign-In',
};

const summaries = {
  'mushroom-next-version-warmup': 'Complete Chapter I Process I: Break the Siege. Sign in on 3 days to receive 2 Basic HH Permits, 500 Oroberyl and other rewards.',
  'mushroom-story': 'Complete the side mission for 600 Oroberyl and other rewards. The mission remains available after the event page closes.',
  'mushroom-old-dam': 'Explore the Old Dam, a new area in Wuling.',
  'mushroom-ceobe-signin': 'Sign in during Kay’s banner to collect up to 5 Roaming Wilderpaw HH Permits.',
  'mushroom-ceobe-trial': 'Try Kay in a fixed squad for 100 Oroberyl, an Arsenal Defense Crate and a Mark of Perseverance.',
  'mushroom-rebuild': 'Rebuild the Exclusion Zone and unlock AIC technology. Rebuilding progress rewards remain available after the event.',
  'mushroom-array-construction': 'Produce and deliver building materials for 1,000 Oroberyl and other rewards. The construction missions are time-limited.',
  'mushroom-marcher-gift': 'Log in and play to obtain Mimino, 5 of her tokens and 6 copies of Star of Tomorrow.',
  'mushroom-lucky-turnip': 'Play minigames and exchange Carrot Cash for 1,000 Oroberyl and other rewards. More games unlock on Dec 23 at 04:00.',
  'mushroom-monument-atrocity': 'Clear the challenge stages for 1,200 Oroberyl and other rewards. More stages unlock on Dec 9 at 04:00.',
  'mushroom-monument-series': 'The first stage is available at launch. Additional stages open on Dec 9 at 04:00.',
  'mushroom-fungi-intro': 'Complete missions at the Old Dam for 1,200 Oroberyl and other rewards.',
  'mushroom-competition': 'Complete challenges for 1,200 Oroberyl, an avatar frame and other rewards. More challenges open on Dec 18 at 04:00.',
  'mushroom-gift-sorting': 'Sort gifts on a conveyor belt in this web event to earn 300 Oroberyl and T-Creds.',
  'mushroom-puzzle-special': 'Solve puzzles in three new spaces to earn 600 Oroberyl and other rewards.',
  'mushroom-war-echo': 'Three cycles with three stages each. Clear all new stages on Normal for 300 Oroberyl.',
  'mushroom-war-echo-alert': 'The new season begins at noon on Dec 16 and runs until update maintenance.',
  'mushroom-sanity-second': 'Complete three daily missions for 4 Emergency Sanity Boosters and 8 Sanity Usage Permits. Missions reset at 04:00.',
};

export function englishEvent(event) {
  const base = event.title.match(/^「([^」]+)」/u)?.[1];
  const banner = ['operator', 'arsenal'].includes(event.category) && banners[base];
  const operator = event.category === 'operator';
  let title = titles[event.id];
  let description = summaries[event.id] || archiveSummary(event.id);
  if (banner || event.nameEn) {
    title = event.nameEn || banner[0];
    if (event.poolKind === 'reconstruction') {
      title += ` · RE-Factor ${operator ? 'Headhunting' : 'Issue'}${event.extraSeriesPhase ? ` #${event.extraSeriesPhase}` : ''}`;
    } else if (operator && event.title.includes('特许寻访') && base !== '辉光庆典') title += ' · Chartered Headhunting';
    if (banner?.[1]) description = `Featured 6★ ${operator ? 'operator' : 'weapon'}: ${banner[1]}.`;
  } else if (event.milestone && !title && titles[event.overlayFor]) {
    title = `${titles[event.overlayFor]} · Update`;
  } else if (event.title.includes('理智补给')) {
    title = `Sanity Supply${event.title.includes('第一期') ? ' I' : event.title.includes('第二期') ? ' II' : ''}`;
    description ||= 'Complete daily missions for Sanity Usage Permits and Emergency Sanity Boosters.';
  }
  const periods = { 'pale-pool-beacon': 'Blood of Rhodes Island', 'pale-pool-thunder': 'Sing the Goldtassels' };
  const endLabel = event.endLabel && periods[event.id]
    ? `End of the third Chartered Headhunting banner, counting ${periods[event.id]} as the first` : event.endLabel;
  const startLabels = { 'roots-update': 'Aug 15, 2026 (time TBA)', 'heirloom-next-version-warmup': 'After maintenance on Jul 10, 2026' };
  return {
    ...event, title: title || event.title, shortName: event.nameEn || banner?.[0] || title,
    symbol: { operator: 'HH', arsenal: 'W', update: '+', limited: 'L', permanent: '∞' }[event.category],
    startLabel: event.startLabel && (startLabels[event.id] || event.startLabel), endLabel,
    description: description || (event.milestone ? 'Additional content unlocks at the indicated time.' : ''),
    related: null, sourceNote: event.sourceNote?.match(/https?:\/\/\S+/gu)?.join(' ') || '',
    original: event,
  };
}
