import { APP_MANIFESTS } from "../registry/AppManifest.js";

const APP_DESCRIPTIONS = APP_MANIFESTS.reduce((acc, manifest) => {
  const key =
    manifest.serviceKey || manifest.title.toLowerCase().replace(/\s+/g, "");
  if (manifest.description) {
    acc[key] = manifest.description;
  }
  return acc;
}, {});

export { APP_DESCRIPTIONS };

export const descriptionMap = {
  feedAndGrowFish:
    "Feed and Grow: Fish is an aquarium simulator by F4 Games. Start with a small selection of bottom feeders, then earn new species through food, achievement, and bond upgrades. Every fish has its own appetite, temperament, and growth stage, so building a balanced tank takes patience as aggressive species chase the timid ones and the food chain turns on itself.",
  catGoesFishing:
    "Start out on an island with a basic rod. Progress into a radar-wielding master fisher-cat scouring the sea for the biggest and baddest fish. Each fish has unique behaviors that you will learn to exploit as you tailor your arsenal of fishing rods to suit your style of play. Mrrrow!",
  tabs: "Totally Accurate Battle Simulator (TABS) is a physics based ragdoll tactics game developed by Landfall Games. Players pit armies of historical, mythological, and absurd units - from mammoths and squires to laser wielding raptors - against each other in a series of wobbly, unpredictable battles where the engine's chaotic physics are just as important as strategy.",
  plagueIncEvolved:
    "Plague Inc: Evolved is a real-time strategy simulation by Ndemic Creations, released in 2016. Players design and evolve a deadly pathogen - bacteria, virus, fungus, or more exotic threats - with the goal of infecting and exterminating the entire human population before a cure is developed.",
  pttr: "Paint the Town Red is a chaotic voxel brawler by South East Games, released in 2021. Players fight through destructible arenas packed with enemies, using fists, blades and brutal finishers in endlessly replayable sandbox carnage.",
  fiveNightsAtFrickbears3:
    "A fan-made parody inspired by Scott Cawthon's Five Nights at Freddy's series. Players sit in a security office, monitor cameras, and survive five nights against haunted animatronics that grow more aggressive as the hours pass.",
  baldisBasicsTeachingOnTwos:
    "A community spin-off of Baldi's Basics in Education and Learning, originally created by Micah McGonigal in 2018. Players collect notebooks and solve increasingly impossible math problems while avoiding Baldi, a teacher who chases them with a ruler whenever an answer is wrong.",
  baldiBalds: "A weird baldi mod.",
  playtimeHellBear5van:
    "The Sprinting Bear5 [PLAYTIME HELL & BEAR5 VAN] is a *Baldi’s Basics* mod focused on fast movement and constant pressure. It features chaotic scenarios like Playtime Hell and Bear5 Van, where quick reactions and tight navigation are key.The mod also includes Freddy Fazbear character, adding to the unpredictable encounters and increasing the overall difficulty",
  antidisestablishmentarianism:
    "Antidisestablishmentarianism is a high-difficulty mod for Baldi’s Basics, known for its fast-paced and chaotic gameplay. It follows the “Baldi Mania” style, focusing on intense mechanics, unpredictable events, and a deliberately over-the-top tone that leans into the humor of things spiraling out of control.",
  minusThree:
    "MINUS THREE (or NEGATIVE THREE) is a mod created by Mauzer2137 on January 19, 2026, based on THREE by amongzac. It was created because the author asked himself, “If there are number mods based on THREE, such as 5, Baldi 67 Basics, 4, and... 5 again, then why wouldn't there be something like -3?”.",
  theMathIsLeaking:
    "An indie horror-comedy short where mathematical equations have begun bleeding into reality. Players navigate a surreal environment as numbers and symbols literally leak from the walls, blending puzzle solving with unsettling atmosphere.",
  helltaker:
    "Helltaker is a free 2018 puzzle game by Łukasz Piskorz (vanripper). Players solve sliding-block puzzles to descend through Hell and assemble a harem of demon girls, accompanied by a stylish art direction and an iconic soundtrack.",
  inscryption:
    "Inscryption is a 2021 deck-building roguelike by Daniel Mullins Games. It blends card battles, escape-room puzzles, and psychological horror across multiple shifting genres, becoming widely praised for its meta narrative and twist-filled story.",
  nightInTheWoods:
    "Night in the Woods is a 2017 narrative adventure by Infinite Fall, following Mae Borowski, a college dropout who returns to her dying mining town. The game explores themes of mental illness, friendship, and small-town decay through dialogue and exploration.",
  daddy:
    "Who's Your Daddy is a 2015 multiplayer comedy game by Joe Williams. One player controls a clueless father trying to babyproof the house while another plays a baby attempting to harm itself in absurd and creative ways.",
  suicideGuy:
    "Suicide Guy is a 2017 first-person puzzle-platformer by Chubby Pixel. Players take the role of a man trapped inside his dreams who must die in increasingly ridiculous ways in order to wake up and save his beer.",
  ytlifeomg:
    "Youtubers Life OMG! is a 2016 simulation game by U-Play Online. Players create a YouTube channel from scratch, recording videos, gaining subscribers, and managing their growing fame and personal life.",
  inStarsAndTime:
    "In Stars and Time is a 2023 indie RPG by insertdisc5. Players follow Siffrin, a hero stuck in a time loop just before defeating the final villain, exploring a melancholic story about repetition, friendship, and grief.",
  stardew:
    "Stardew Valley is a 2016 farming simulation RPG developed solo by Eric 'ConcernedApe' Barone. Inspired by Harvest Moon, players inherit a rundown farm and rebuild it while fishing, mining, befriending townsfolk, and exploring monster-filled caves.",
  minecraft:
    "Minecraft is a sandbox game originally created by Markus 'Notch' Persson and released by Mojang in 2011. Players gather blocks, craft tools, build structures, and survive against monsters in procedurally generated worlds, becoming the best-selling video game of all time.",
  purplePlace:
    "Purble Place is a 2007 children's puzzle game bundled with Windows Vista and 7. It includes three minigames - Purble Pairs, Comfy Cakes, and Purble Shop - all designed to teach memory, logic, and pattern recognition.",
  pokemon:
    "Pokémon is a long-running monster-collecting RPG franchise created by Satoshi Tajiri and released by Game Freak in 1996. Players capture, train, and battle creatures called Pokémon while exploring vast regions and challenging Gym Leaders.",
  pokemonRed:
    "Pokémon Red is the original 1996 Game Boy entry of the Pokémon series. Players travel through the Kanto region, catch 151 Pokémon, defeat eight Gym Leaders, and become the Pokémon Champion.",
  pokemonEmerald:
    "Pokémon Emerald is the 2004 enhanced version of Ruby and Sapphire for the Game Boy Advance. Set in the Hoenn region, it adds the Battle Frontier and features both Groudon and Kyogre alongside the cover legendary Rayquaza.",
  pokemonPlatinum:
    "Pokémon Platinum is the 2008 third version of the Sinnoh games for the Nintendo DS. It expands on Diamond and Pearl with the alternate Distortion World dimension and Giratina's Origin Forme as its mascot.",
  pokemonHeartgold:
    "Pokémon HeartGold is the 2009 Nintendo DS remake of the original Game Boy Color title Pokémon Gold. Players journey across Johto and Kanto, accompanied by a walking Pokémon partner that follows them in real time.",
  pokemonWhite:
    "Pokémon White is one of the two 2010 Generation V games for the Nintendo DS, set in the Unova region. It introduces 156 new Pokémon, fully animated battle sprites, and a story focused on the morality of Pokémon training.",
  pokemonWhite2:
    "Pokémon White 2 is a 2012 direct sequel set in Unova two years after the original. It features new areas, expanded story content, and the Pokémon World Tournament, where players battle classic Gym Leaders and Champions.",
  tetris:
    "Tetris is a tile-matching puzzle game created by Alexey Pajitnov in 1984 in the Soviet Union. Players rotate and arrange falling tetrominoes to clear horizontal lines, becoming one of the most influential and best-selling video games ever made.",
  mario:
    "Super Mario is Nintendo's flagship platformer franchise, starring Mario, an Italian plumber created by Shigeru Miyamoto in 1981. Players run, jump, and stomp through Mushroom Kingdom levels to rescue Princess Peach from Bowser.",
  pacman:
    "Pac-Man is a seminal 1980 maze arcade game created by Toru Iwatani for Namco, designed to appeal to a wider audience through non-violent, food-themed gameplay. Players navigate a yellow, circle-shaped character through a maze, eating dots while avoiding four colorful ghosts.",
  sonic:
    "Sonic the Hedgehog is a high-speed platformer franchise created by Yuji Naka, Naoto Ohshima, and Hirokazu Yasuhara for Sega in 1991. Players control a blue hedgehog who runs at supersonic speeds, collecting rings and stopping the evil Dr. Robotnik.",
  terraria:
    "Terraria is a 2D sandbox adventure game developed by Re-Logic, first released in 2011. Players dig, build, fight bosses, and explore procedurally generated worlds in a mix of Minecraft-style crafting and Metroidvania combat.",
  pvz: "Plants vs. Zombies is a 2009 tower defense game by PopCap Games. Players defend their suburban home from waves of comedic zombies by planting offensive and defensive flora across their lawn.",
  pvzGe:
    "Plants vs. Zombies 2 Gardenless is a fan-made remix of PopCap's 2013 sequel that strips away energy systems and gardens, focusing purely on the tower defense action across the original's time-traveling worlds.",
  subwaySurfers:
    "Subway Surfers is a 2012 endless runner mobile game by Kiloo and SYBO Games. Players control a young graffiti artist fleeing a grumpy inspector, dodging trains and obstacles while collecting coins.",
  subwaySurfersmonaco:
    "Subway Surfers: Monaco is a location-themed expansion of the endless runner, transporting players to the glamorous streets of Monaco. The game retains the core dodge-and-collect gameplay with new visuals, obstacles, and themed characters inspired by the principality.",
  undertaleSans:
    "A standalone fan recreation of the legendary Sans boss fight from Undertale's Genocide route. Considered one of the most difficult battles in modern gaming, it tests reflexes, pattern memory, and persistence.",
  undertale:
    "Undertale is a 2015 RPG developed solo by Toby Fox. Players control a child who falls into the Underground, a realm of monsters, and choose whether to fight or befriend them in a story that adapts to every decision.",
  upstream:
    "Upstream is a puzzle-platformer game where players navigate through challenging levels by manipulating water currents and environmental elements. The game combines physics-based puzzles with platforming mechanics as players guide their character upstream against the flow.",
  deltarune:
    "Deltarune is an episodic RPG by Toby Fox, the creator of Undertale, with the first chapter released in 2018. Players follow Kris and friends through alternate worlds in a story that builds on Undertale's universe with new mechanics and themes.",
  balatro:
    "Balatro is a 2024 poker-based roguelike deckbuilder developed solo by LocalThunk. Players build poker hands enhanced by joker cards that warp the rules into chaotic and creative scoring combos.",
  balatroModded:
    "Balatro modded is a modified version of the poker roguelike deckbuilder with additional content, custom jokers, and enhanced gameplay features.",
  brotato:
    "Brotato is a 2023 top-down arena roguelite by Blobfish. Players control a potato wielding up to six weapons at once, surviving short waves of aliens with auto-firing combat and rapid build experimentation.",
  brotatoPaws:
    "Brotato: Paws & Claws is an official 2024 expansion-style spinoff of Brotato that adds new feline characters, weapons, and items, expanding on the original's fast-paced auto-shooter gameplay.",
  geometryDash:
    "Geometry Dash is a 2013 rhythm-based platformer by Robert Topala. Players guide a geometric icon through tightly synced obstacle courses set to electronic music, with a massive community-created level library.",
  cuphead:
    "Cuphead is a 2017 run-and-gun action game developed by Studio MDHR. Famous for its 1930s-inspired hand-drawn animation and jazz soundtrack, the game centers around a series of brutally difficult boss fights.",
  hollowKnight:
    "Hollow Knight is a 2017 Metroidvania by Team Cherry. Players explore the ruined insect kingdom of Hallownest as a small nameless knight, uncovering its tragic history through atmospheric exploration and challenging combat.",
  hollowKnightSS:
    "Hollow Knight: Silksong is the long-awaited sequel to Hollow Knight by Team Cherry. Players control Hornet, the agile princess-protector of Hallownest, in a brand new kingdom filled with new enemies, tools, and music.",
  celeste:
    "Celeste is a 2018 precision platformer by Maddy Makes Games. Players guide Madeline as she climbs the titular mountain, using tight controls and air dashes while a heartfelt story explores anxiety and self-acceptance.",
  fnaf: "Five Nights at Freddy's is a horror franchise created by Scott Cawthon, beginning in 2014. Players act as a night security guard at Freddy Fazbear's Pizza, monitoring cameras and managing limited power to survive killer animatronics.",
  fnafSl:
    "Five Nights at Freddy's: Sister Location is the 2016 fifth entry in the FNAF series. Set in a sister location of Freddy Fazbear's Pizza, it features unique nightly tasks and a more cinematic story than its predecessors.",
  fnafps:
    "Freddy Fazbear's Pizzeria Simulator is a 2017 mix of business simulation and horror by Scott Cawthon. Players manage a pizzeria during the day and survive nightly attacks by salvaged animatronics in their office.",
  fnafucn:
    "Ultimate Custom Night is a 2018 free FNAF entry that combines characters from across the entire series. Players configure 50 animatronics with adjustable difficulty in a single endless office defense scenario.",
  fnafworld:
    "FNAF World is a 2016 RPG spin-off by Scott Cawthon, where the FNAF animatronics become friendly party members. Players explore a colorful overworld and engage in turn-based battles full of references to the main series.",
  game2048:
    "2048 is a 2014 sliding tile puzzle by Italian developer Gabriele Cirulli, based on earlier games like Threes! Players merge numbered tiles on a 4×4 grid by sliding them, doubling values to reach the elusive 2048 tile.",
  flappyBird:
    "Flappy Bird is a 2013 mobile arcade game by Vietnamese developer Dong Nguyen. Players tap to flap a bird through gaps between green pipes, gaining a cult following for its punishing simplicity before being pulled from stores.",
  BalloonsTd5:
    "Bloons Tower Defense 5 is the 2011 fifth installment of Ninja Kiwi's tower defense series. Players strategically place monkey towers along winding paths to pop waves of escaping balloons across themed maps.",
  BalloonsTd6:
    "Bloons TD 6 is Ninja Kiwi's 2018 sequel that brings the series into 3D. It features upgradeable heroes, three skill paths per tower, co-op multiplayer, and constant content updates.",
  cutTheRope:
    "Cut the Rope 2 is a 2013 physics puzzle game by ZeptoLab. Players slice ropes and use new mechanics to feed candy to Om Nom, the franchise's signature green creature, through hundreds of cleverly designed levels.",
  happyWheels:
    "Happy Wheels is a 2010 ragdoll physics game by Jim Bonacci. Players choose flawed characters and bizarre vehicles to navigate gory, often deadly obstacle courses, building a strong community for its level editor.",
  vampireSurvivors:
    "Vampire Survivors is a 2022 indie roguelite by poncle. Players survive timed waves of monsters using auto-attacking weapons, leveling up to combine items into devastating evolved abilities.",
  slimeRancher:
    "Slime Rancher is a 2017 first-person sandbox game by Monomi Park. Players explore alien planets, vacuum up adorable slimes, and run a ranch by feeding, breeding, and selling slime byproducts.",
  omori:
    "Omori is a 2020 psychological horror RPG by Omocat. Players follow a quiet child named Omori through dreamlike worlds and the real world, gradually uncovering deeply emotional truths about loss and trauma.",
  ultrakill:
    "ULTRAKILL is a 2020 fast-paced first-person shooter by Arsi 'Hakita' Patala. Inspired by classic boomer shooters and stylish action games, players play as a robotic killer descending through a violent reimagining of Hell.",
  baldi:
    "Baldi's Basics in Education and Learning is a 2018 horror-parody game by Micah McGonigal. Built to mimic 1990s edutainment software, players collect notebooks and answer math questions while being pursued by an angry teacher.",
  granny:
    "Granny is a 2017 horror game by DVloper. Players are trapped in a creepy old house with five days to escape, while Granny - an elderly woman with extremely sharp hearing - patrols the rooms.",
  bendy:
    "Bendy and the Ink Machine is a 2017 first-person horror game by Joey Drew Studios. Players explore an abandoned 1930s-style cartoon studio, uncovering its dark secrets while being hunted by ink-soaked creatures.",
  gtaVc:
    "Grand Theft Auto: Vice City is a 2002 open-world action game by Rockstar Games. Set in a 1980s Miami pastiche, it follows mobster Tommy Vercetti as he builds a criminal empire across the neon-lit city.",
  garrysMod:
    "Garry's Mod is a 2006 sandbox game by Facepunch Studios, originally a mod for Half-Life 2. It allows players to spawn objects, build contraptions with physics tools, and play countless community-made gamemodes.",
  papaGames:
    "Papa's Games is a series of restaurant-management games by Flipline Studios, beginning with Papa's Pizzeria in 2007. Players take customer orders and prepare food in increasingly detailed cooking simulations.",
  trollface:
    "Trollface Quest is a series of point-and-click puzzle games by Spil Games. Players solve absurd, often unfair puzzles with the goal of pulling off the perfect troll punchline in each scene.",
  jackSmith:
    "Jacksmith is a 2012 weapon-crafting game by Flipline Studios. Players play as a donkey blacksmith who forges custom swords, axes, and bows for an army of adventurers, battling waves of monsters along the way.",
  cactusMcCoy:
    "Cactus McCoy is a 2011 platformer by Flipline Studios. Players control a treasure hunter cursed into a living cactus, battling bandits across the Old West with combo-based melee combat and improvised weapons.",
  cactusMcCoy2:
    "Cactus McCoy 2: The Ruins of Calavera is the 2012 sequel by Flipline Studios. The cactus hero returns with deeper combat, more weapons, and an expanded world to plunder.",
  henry:
    "The Henry Stickmin Collection is a 2020 release by PuffballsUnited that bundles all six Henry Stickmin choose-your-own-path comedy adventures, ranging from prison escapes to international heists.",
  henryBank:
    "Breaking the Bank is the 2008 first Henry Stickmin game by PuffballsUnited. Players choose hilarious tools and methods for stickman Henry to rob a bank, with most attempts ending in failure.",
  henryPrison:
    "Escaping the Prison is the 2009 second Henry Stickmin game by PuffballsUnited. Henry is incarcerated, and players choose between three escape routes, each with multiple branching ending paths.",
  henryAirship:
    "Infiltrating the Airship is the 2010 third Henry Stickmin game by PuffballsUnited. Henry must sneak aboard the Toppat Clan's massive airship, leading into the series' larger storyline.",
  henryDiamond:
    "Stealing the Diamond is the 2011 fourth Henry Stickmin game by PuffballsUnited. Henry attempts to steal the world-famous Tunisian Diamond from a heavily guarded museum.",
  henryComplex:
    "Fleeing the Complex is the 2015 fifth Henry Stickmin game by PuffballsUnited. Henry has been captured and imprisoned in a top-security facility, with multiple wildly different escape routes leading to different sequels.",
  badIceCream:
    "Bad Ice-Cream is a 2010 puzzle action game by Nitrome. Players control a sentient ice cream cone collecting fruit through icy mazes while creating and breaking ice walls to outsmart enemies.",
  badIceCream2:
    "Bad Ice-Cream 2 is the 2012 sequel by Nitrome that introduces multiplayer modes, new flavors of ice cream, and additional enemies in its top-down maze puzzles.",
  badIceCream3:
    "Bad Ice-Cream 3 is the 2014 third entry by Nitrome, expanding the series with new co-op and competitive modes alongside refined puzzle-action gameplay.",
  pinball:
    "3D Pinball: Space Cadet is a pinball video game bundled with Microsoft Windows from 95 through XP. Originally part of the 1995 Full Tilt! Pinball pack, it features a futuristic Space Cadet table.",
  jetpack:
    "Jetpack Joyride is a 2011 endless runner by Halfbrick Studios. Players control Barry Steakfries as he hijacks a machine-gun jetpack, dodging lasers, missiles, and zappers in a bullet-strewn lab.",
  fruitNinja:
    "Fruit Ninja is a 2010 mobile game by Halfbrick Studios. Players slice flying fruit with finger swipes that act as a katana, while carefully avoiding bombs that end the game.",
  raft: "Raft is a 2018 survival game by Redbeet Interactive. Players are stranded on a tiny floating raft in the middle of the ocean, expanding it with hooked debris while fending off sharks and exploring islands.",
  yandereSim:
    "Yandere Simulator is a long-developing stealth game by YandereDev. Players control Ayano Aishi, a schoolgirl obsessed with her crush, who must eliminate rivals in subtle or violent ways without being caught.",
  tattletail:
    "Tattletail is a 2016 first-person horror game by Waygetter Electronics. Set in 1998 on Christmas Eve, players care for a noisy 'Tattletail' toy while hiding from its hostile mother, Mama Tattletail.",
  kindergarten:
    "Kindergarten is a 2017 dark comedy puzzle adventure by SmashGames. Players experience the same school day in a deeply messed-up kindergarten, manipulating classmates and teachers across branching storylines.",
  kindergarten2:
    "Kindergarten 2 is the 2019 sequel by SmashGames. Set in the same disturbed school, it expands the puzzle-and-choices formula with new students, more mysteries, and even darker humor.",
  kindergarten3:
    "Kindergarten 3 is the upcoming third entry in the Kindergarten series by SmashGames, continuing the dark comedy adventure with new mysteries and unhinged classroom chaos.",
  goi: "Getting Over It with Bennett Foddy is a 2017 punishing climbing game. Players control a man stuck in a cauldron, using only a Yosemite hammer to scale a mountain of obstacles, with one slip undoing hours of progress.",
  milkInside:
    "Milk inside a bag of milk inside a bag of milk is a 2020 short visual novel by Nikita Kryukov. Players narrate for a struggling young woman whose simple errand becomes a window into her mental state.",
  milkOutside:
    "Milk outside a bag of milk outside a bag of milk is the 2021 sequel by Nikita Kryukov. It continues the surreal, deeply personal story of the same protagonist, exploring her inner world and family relationships.",
  paint:
    "JS Paint is a faithful web recreation of Microsoft Paint by Isaiah Odhner. It rebuilds the classic Windows drawing tool in JavaScript with extra features like multi-user collaborative editing.",
  photopea:
    "Photopea is a powerful free web-based image editor created by Ivan Kutskir, first released in 2013. It supports PSD, AI, and Sketch files, offering a Photoshop-like interface entirely in the browser.",
  fancyPants:
    "The Fancy Pants Adventure is a 2006 platformer series by Brad Borne, starring a stick-figure boy in fancy pants. Known for its fluid animation and freeform movement, it became a Flash gaming icon.",
  fancyPants2:
    "Fancy Pants Adventure: World 2 is the 2008 sequel by Brad Borne. It expands the original with new enemies, levels, and weapons, including the iconic pencil sword.",
  fancyPants3:
    "Fancy Pants Adventure: World 3 is the 2012 third entry by Brad Borne. It refines the series' signature smooth platforming with branching levels and more complex worlds to explore.",
  earnToDie:
    "Earn to Die is a 2011 vehicular platformer by Not Doppler. Players drive across desolate post-apocalyptic landscapes, smashing through zombies and earning cash to upgrade their car between runs.",
  earnToDie2012:
    "Earn to Die 2012 is the 2012 enhanced version by Not Doppler. It adds new vehicles, upgrades, and bigger levels to the zombie-crushing driving formula.",
  earnToDie2012part2:
    "Earn to Die 2012: Part 2 is the 2013 second chapter by Not Doppler. The journey across the wasteland continues with new terrain, bigger upgrades, and even more zombies to flatten.",
  earnToDieExodus:
    "Earn to Die: Exodus is a 2013 entry in Not Doppler's vehicular zombie series, featuring new levels and content that extend the road trip across the apocalypse.",
  strikeForce:
    "StrikeForce Kitty is a 2014 game by PINPIN Team. Players lead a team of cat warriors dressed in absurd costumes through autorunning levels to rescue a kidnapped princess from foxes.",
  strikeForce2:
    "StrikeForce Kitty 2 is the 2015 sequel by PINPIN Team. It expands the cat-warrior formula with new costumes, abilities, and tougher fox enemies to defeat.",
  zombotron:
    "Zombotron is a 2011 side-scrolling shooter by Ant.Karlov. Players explore a dangerous post-apocalyptic planet using guns, grenades, and physics-based environments to fight off zombies and robots.",
  zombotron2:
    "Zombotron 2 is the 2012 sequel by Ant.Karlov. It expands the original with deeper RPG-style upgrades, more weapons, and larger explorable maps.",
  zombotron2Time:
    "Zombotron 2: Time Machine is the 2013 follow-up by Ant.Karlov. It adds a time-travel narrative twist while continuing the run-and-gun action of the original Zombotron series.",
  redBall4:
    "Red Ball 4 is a 2014 physics-based platformer by FDG Entertainment. Players guide a brave red ball through forests, factories, and outer space, defeating square enemies trying to flatten the world.",
  fixItFelix:
    "Fix-It Felix Jr. is a fictional 8-bit arcade game from Disney's 2012 film Wreck-It Ralph. Players control Felix as he repairs a building using his magic hammer while avoiding Ralph's thrown bricks.",
  rotate:
    "Rotate is a minimalist puzzle-platformer where players manipulate gravity by rotating the world. Levels challenge spatial reasoning as players guide a character to the goal through shifting orientations.",
  bobTheRobber:
    "Bob the Robber is a 2012 stealth platformer by Meow Beast and Kizi. Players control Bob, a self-styled noble thief who sneaks past guards and security systems to steal from corrupt establishments.",
  bobTheRobber2:
    "Bob the Robber 2 is the 2013 sequel that builds on the original's stealth puzzles with new gadgets, larger levels, and more elaborate heists.",
  bobTheRobber3:
    "Bob the Robber 3 is the 2014 third entry that expands Bob's career into international locations, adding more complex security systems and larger banks to crack.",
  bobTheRobber4:
    "Bob the Robber 4: France is a 2016 entry where master thief Bob travels to France for a series of heists targeting cultural landmarks and high-security vaults.",
  bobTheRobber4Russia:
    "Bob the Robber 4: Russia continues the globetrotting heist series with stages set across cold Russian cities and Cold War-themed buildings.",
  bobTheRobber4Japan:
    "Bob the Robber 4: Japan moves the stealth heist action to neon-lit Japanese cities, with new enemies and modern security systems to outsmart.",
  bobTheRobber5:
    "Bob the Robber 5: Temple Adventure shifts the series into Indiana Jones territory, sending Bob into ancient temples filled with traps, treasure, and tomb guardians.",
  solarSmash:
    "Solar Smash is a 2020 planet-destruction simulator by Paradyme Games. Players obliterate planets with weapons ranging from missiles and lasers to black holes and alien invasions.",
  swordsSouls:
    "Swords and Souls is a 2015 action-RPG by Soul Game Studio. Players train a warrior through skill-based minigames, then battle through arenas with progressively unlocked combat abilities.",
  mutantFighting:
    "Mutant Fighting Cup is a 2013 turn-based fighting game by Aniwey. Players genetically modify a mutant pet, equipping it with claws, horns, and powers, then enter a global tournament.",
  mutantFighting2:
    "Mutant Fighting Cup 2 is the 2015 sequel that expands the breeding and combat mechanics with deeper customization, new mutations, and a worldwide tournament structure.",
  infectonator:
    "Infectonator is a 2011 strategy game by Toge Productions. Players unleash a zombie virus on cities around the world, infecting civilians and toppling governments through chain reactions.",
  infectonator2:
    "Infectonator 2 is the 2012 sequel by Toge Productions. It expands the world conquest formula with more cities, deeper upgrades, and unlockable boss zombies.",
  intrusion2:
    "Intrusion 2 is a 2012 side-scrolling action game by Aleksey Abramenko. It features highly detailed physics, polished gunplay, and explosive set pieces inspired by classic run-and-gun titles.",
  aground:
    "Aground is a 2018 mining and crafting RPG by Fancy Fish Games. Players are stranded on a mysterious island and must build a community, tame dragons, and eventually leave the planet.",
  corporationInc:
    "Corporation Inc. is a 2011 management simulation by Adult Swim Games and Brad Borne. Players construct and manage a sprawling office building, hiring employees and unlocking outrageous departments.",
  isaac:
    "The Binding of Isaac is a 2011 roguelike by Edmund McMillen and Florian Himsl. Players guide a crying child through a procedurally generated basement filled with monsters, items, and disturbing biblical imagery.",
  isaacRebirth:
    "The Binding of Isaac: Rebirth is the 2014 remake by Nicalis. It rebuilds the original on a new engine with massively expanded content, new endings, and additional characters and items.",
  isaacRepentance:
    "The Binding of Isaac: Repentance is the 2021 final expansion for Rebirth. It adds massive new content including alternate paths, characters, bosses, and items expanding the roguelike to its definitive form.",
  dan: "Dan the Man is a 2015 action platformer by Halfbrick Studios. Inspired by classic 8-bit beat 'em ups, players brawl through pixelated levels using a fluid combo system.",
  jojo: "JoJo's Bizarre Adventure: Heritage for the Future is a 1998 arcade fighting game by Capcom. Based on Hirohiko Araki's manga, it features a unique 'Stand' mechanic that adds a controllable second character to each fighter.",
  fistPunch:
    "Fist Punch is a Cartoon Network beat 'em up based on Regular Show. Players control Mordecai and Rigby fighting through hordes of enemies in slapstick brawler combat.",
  jumpingFinn:
    "Jumping Finn is a 2012 mobile and Flash game by Cartoon Network, based on Adventure Time. Players launch Finn out of Jake's stretchy arms in a slingshot-style distance game.",
  breakTheWorm:
    "Break the Worm is a small physics-based action game where the goal is to destroy an oversized worm using projectiles and environmental hazards across multiple stages.",
  finnAndBones:
    "Finn and Bones is an Adventure Time platformer in which Finn descends into a haunted skeletal underworld to rescue Jake, fighting and jumping through bone-filled dungeons.",
  zombieTd:
    "Zombie TD is a tower defense game where players place military units along paths to halt waves of advancing zombies, upgrading their defenses between rounds.",
  breach:
    "Breach is an action-shooter game where players battle hostile forces in destructible environments, blending fast gunplay with squad-based tactics.",
  trinitas:
    "Trinitas is an indie puzzle-platformer that blends precise movement with abstract visuals, challenging players to solve environmental puzzles across stylized levels.",
  newyorkShark:
    "New York Shark is a 2010 destruction game by GameLoft and Pyrozen. Players control a giant shark rampaging through New York City, eating swimmers, leaping at helicopters, and demolishing landmarks.",
  mobyDick:
    "Moby Dick: The Video Game is a destruction game inspired by Herman Melville's novel. Players control the legendary white whale, devouring fishermen and sinking ships across the ocean.",
  mobyDick2:
    "Moby Dick 2 is the sequel that expands on the original ship-destruction sandbox with new locations, more abilities, and bigger boats to sink.",
  myRustySubmarine:
    "My Rusty Submarine is an underwater exploration game where players pilot a deteriorating submarine through ocean depths, managing oxygen, repairs, and encounters with sea creatures in a survival adventure.",
  elfStory:
    "Elf Story is a 2013 indie platformer that follows a small elf on a heartfelt journey through a stylized fantasy world full of light puzzles and atmospheric storytelling.",
  swarmQueen:
    "Swarm Queen is a 2014 strategy game by Long Animals. Players command a hive of insects to overrun enemy bases, balancing breeding, expansion, and combat units.",
  kamikazePigs:
    "Kamikaze Pigs is a 2013 physics game where players launch armored pigs into structures to demolish enemy buildings, blending Angry Birds-style aiming with detonation puzzles.",
  icyFishes:
    "Icy Fishes is a 2013 underwater action game where players control a small fish that grows by eating others, evolving into a true terror of the icy seas.",
  feedUs6:
    "Feed Us 6: Lost Island is a 2013 entry in Pyrozen's piranha-driven destruction series. Players control a swarm of carnivorous fish devouring swimmers, boats, and even helicopters.",
  superrobotwar:
    "Super Robot War is a tactical robot combat game where players pilot mechs through battles inspired by classic Japanese super robot anime.",
  commandoAssault:
    "Commando Assault is a side-scrolling action shooter where players lead a heavily armed commando through war zones, defending bases and pushing the front line forward.",
  feedUsPirates:
    "Feed Us: Pirates is a Pyrozen entry in the Feed Us series. Players control a horde of piranhas attacking pirate ships and tropical victims in a violent feeding frenzy.",
  epicbossfighter2:
    "Epic Boss Fighter 2 is a 2014 boss-rush shooter by Pixelbomb Games. Players upgrade their ship between battles and face off against ever more elaborate alien bosses.",
  avatarFortressFight2:
    "Avatar Fortress Fight 2 is a Cartoon Network strategy game based on Avatar: The Last Airbender. Players defend their fortress with element-based units against waves of enemies.",
  incredibles:
    "The Incredibles is a series of tie-in games based on Pixar's 2004 superhero film. Players control members of the Parr family, using their powers to defeat villains across action levels.",
  savagePursuit:
    "Savage Pursuit is an action game centered on intense chase sequences, blending platforming, combat, and reflex-driven obstacles to outpace the pursuer.",
  theVisitor:
    "The Visitor is a 2007 point-and-click puzzle game by Zeebarf. Players control a worm-like alien that consumes everything in its path, evolving with each meal.",
  obama:
    "Obama Alien Defense is a 2010 satirical tower-defense game where Barack Obama defends Earth from an alien invasion using upgradeable weapons and Secret Service tactics.",
  angryGranToss:
    "Angry Gran Toss is a 2011 launcher game by Ace Viral. Players punch, kick, and launch an angry grandma as far as possible across the level using upgrades earned mid-flight.",
  roads:
    "Slow Roads is a 2022 endless driving simulator created by Anslo. Players cruise through procedurally generated landscapes with calming visuals and minimal gameplay pressure.",
  repo: "R.E.P.O. is a co-op horror extraction game where players work as employees of a shady company, retrieving valuable items from haunted environments while avoiding monsters.",
  flight:
    "Flight is a 2011 launching game by Armor Games. Players guide a paper airplane across the world, earning currency between runs to upgrade for greater distance.",
  frogDares:
    "Frog Dares is an action platformer where players control a brave frog hopping through dangerous environments, dodging hazards and overcoming obstacles.",
  candyCrush:
    "Candy Crush Saga is a 2012 match-three puzzle game by King. Players swap colorful candies to clear levels with hundreds of objectives, becoming a global mobile gaming phenomenon.",
  oneshot:
    "OneShot is a 2016 puzzle adventure by Future Cat. Players guide a child named Niko through a dying world to restore the sun, with mechanics that break the fourth wall and use the player's own computer.",
  shark:
    "Hungry Shark Evolution is a fast-paced, 3D arcade action game where players control various sharks, starting from a small reef shark and evolving into massive predators like the Megalodon. The primary goal is to survive by eating fish, humans, and sea creatures while avoiding hazards like mines and fishermen",
  tankTrouble:
    "Tank Trouble is a 2010 multiplayer top-down tank game by Mads Purup. Up to three players battle in compact mazes, bouncing shells off walls in chaotic short matches.",
  doodle:
    "Grab your wand and help fend off a ghostly catastrophe. In this Doodle you'll swipe spells, save your friends, and help restore the peace at the Magic Cat Academy.",
  halfLife:
    "Half-Life is a 1998 first-person shooter by Valve. Players control physicist Gordon Freeman as he fights aliens and a shadowy military force after a research experiment goes catastrophically wrong.",
  angryBirdsOnline:
    "Angry Birds is a 2009 physics puzzle game by Rovio Entertainment. Players slingshot wingless birds at fortresses built by green pigs to recover stolen eggs.",
  angryBirdsChrome:
    "Angry Birds for Chrome is a 2011 official Google Chrome version of Rovio's Angry Birds, featuring exclusive Chrome-themed levels and browser-optimized controls.",
  angryBirdsSd:
    "Angry Birds Showdown is a competitive entry in the Angry Birds franchise, pitting players against one another in fast-paced challenges based on the classic slingshot mechanics.",
  angryBirdsSpace:
    "Angry Birds Space is a 2012 sequel by Rovio. The slingshot puzzles are reinvented with low-gravity physics, planetary orbits, and brand new bird abilities suited for outer space.",
  angryBirdsHalloween:
    "Angry Birds Halloween, also known as Angry Birds Seasons: Trick or Treat, is a 2010 spooky DLC for Rovio's franchise, featuring jack-o'-lanterns and Halloween-themed pig fortresses.",
  angryBirdsEpic:
    "Angry Birds Epic is a 2014 turn-based RPG by Rovio and Chimera Entertainment. Players assemble parties of birds with classes and equipment to battle across a fantasy version of Piggy Island.",
  badPiggies:
    "Bad Piggies is a 2012 physics-based construction game by Rovio. Players build wacky vehicles for the green pigs to navigate obstacle courses and steal eggs from the Angry Birds.",
  holeio:
    "Hole.io is a 2018 multiplayer .io game by Voodoo. Players control a black hole on city streets, growing larger by swallowing objects, vehicles, and even other players.",
  nso: "Needy Streamer Overload is a 2022 narrative game by WSS Playground. Players manage the life and stream of a troubled girl who broadcasts as the e-girl persona OMGkawaiiAngel.",
  doom: "Doom is a 1993 first-person shooter by id Software, designed by John Carmack and John Romero. Players battle demons across a Mars research base in a game widely credited as defining the FPS genre.",
  doom2:
    "Doom II: Hell on Earth is the 1994 sequel by id Software. The demonic invasion has reached Earth, and the Doom Slayer must fight through ruined cities with the deadly new Super Shotgun.",
  soultheraAscendant:
    "Made by reeyuki! Enter a fast-paced roguelike survival where you control a wandering ghost battling relentless waves of enemies. Move through cursed lands while your spectral weapons automatically strike anything that comes near.",
  voraxier:
    "Made by reeyuki! Devour humans, collect meat & gems, evolve claws, tails & turrets, spawn bots, gather spaceship parts, and claim idle & daily rewards to conquer new planets",
  yukiJump: "Made by reeyuki! Yuki Jump Helix is a platformer casual game.",
  thereIsNoGame:
    "There Is No Game: Wrong Dimension is a 2020 meta point-and-click adventure by Draw Me a Pixel. The game insists it doesn't exist, while the narrator argues with the player across multiple genres.",
  tinyFishing:
    "Tiny Fishing is a relaxing idle fishing game where players cast a line, upgrade their gear, and reel in deeper and stranger fish from progressively richer waters.",
  ddlc: "Doki Doki Literature Club! is a 2017 visual novel by Team Salvato. What appears to be a cute high-school romance about poetry quickly transforms into a psychological horror experience that breaks its own rules.",
  amongUs:
    "Among Us is a 2018 social deduction game by Innersloth. Players are crewmates aboard a spaceship, completing tasks while one or more impostors secretly try to kill them all without being caught.",
  gunMayhem:
    "Gun Mayhem is a 2012 platform shooter by Kevin Gu. Players battle bots or friends across small platforms, using an arsenal of weapons to knock opponents off the stage.",
  gunMayhem2:
    "Gun Mayhem 2 is the 2013 sequel by Kevin Gu. It expands the platform-fighter formula with new weapons, customizable characters, and a deeper campaign mode.",
  dadnme:
    "Dad 'n Me is a 2005 beat 'em up by Newgrounds Studios and the Behemoth. Players control a violent child whose furious father has trained him to brutally beat up other kids on the playground.",
  alienHominid:
    "Alien Hominid is a 2004 run-and-gun shooter by The Behemoth. After his UFO is shot down, a small yellow alien must blast through FBI agents and KGB forces to recover his ship.",
  effingWorms:
    "Effing Worms is a 2010 action game by Effing Games. Players control a giant worm bursting from the ground to devour humans and tanks, growing larger with each kill.",
  effingWorms2:
    "Effing Worms 2 is the 2012 sequel by Effing Games, adding new biomes, prey, and upgrade trees to the worm-as-monster carnage of the original.",
  starBound:
    "Starbound is a 2016 sandbox adventure by Chucklefish. Players explore an infinite procedurally generated universe, mining, building, fighting, and questing across alien planets.",
  buckShot:
    "Buckshot Roulette is a 2023 horror game by Mike Klubnika. Players face off against a sinister dealer in a deadly variant of Russian roulette using a shotgun and tactical items.",
  cloverpit:
    "Cloverpit is a horror game where players are trapped in a strange room and must operate eerie slot machines to escape, blending gambling mechanics with psychological dread.",
  littleAlchemy2:
    "Little Alchemy 2 is a 2017 crafting puzzle game by Recloak. Players combine basic elements like fire, water, earth, and air to discover hundreds of items, creatures, and concepts.",
  lobotomyCorporation:
    "Lobotomy Corporation is a 2018 management simulation by Project Moon. Players run a facility containing dangerous supernatural creatures called Abnormalities, balancing containment, energy production, and employee safety in a dark sci-fi setting.",
  clusterRush:
    "Cluster Rush is a 2021 first-person platformer by Landfall Games. Players leap across a swarm of moving trucks, using momentum and quick reflexes to avoid plummeting to their doom.",
  fez: "Fez is a 2012 puzzle-platformer by Polytron Corporation. Players control Gomez, a 2D creature living in a 2D world who discovers a third dimension, rotating the world in 3D to navigate puzzles and uncover secrets.",
  smashComputer:
    "Smash Your Computer is a casual stress-relief game where players destroy a virtual PC with various weapons, satisfying the impulse to break technology without consequences.",
  years400:
    "400 Years is a 2013 puzzle adventure by Scriptwelder. Players control a stone golem with the goal of preventing a cataclysm 400 years in the future, with the ability to wait centuries between actions.",
  smashyCity:
    "Smashy City is a 2015 destruction game by The Binary Mill. Players control giant monsters and stomp through blocky cities, smashing buildings and battling military forces.",
  taskManagerApp:
    "Monitor running apps, track system performance, and force-close unruly windows from one dashboard.",
  weatherApp:
    "Real-time weather and forecasts served up in a clean, no-nonsense dashboard.",
  calculatorApp:
    "Quick arithmetic and everyday calculations, modeled after classic OS calculators.",
  settingsApp:
    "Tweak themes, behavior, and system preferences from one central panel.",
  aboutApp: "Version numbers, developer credits, and the story behind YukiOS.",
  newsApp:
    "Catch up on what's new with changelogs, features, and recent updates at a glance.",
  explorer:
    "Browse, organize, and manage your virtual files with familiar folder navigation.",
  notepad: "Jot down notes, draft ideas, or edit plain text without any fuss.",
  browserApp:
    "Surf the web from inside your virtual desktop with the built-in Yuki Browser.",
  yukiDevTools:
    "Yuki Dev Tools loads IT Tools in a themed iframe and keeps it synced with YukiOS CSS variables.",
  terminal:
    "Fire up the command line for scripts, system commands, and developer tools.",
  music:
    "Stream and play audio while you work, browse, or relax on the desktop.",
  cameraApp:
    "Snap screenshots or record webcam footage right from your desktop.",
  steamApp:
    "Your game library, wrapped in a Steam-style storefront interface built right into YukiOS.",
  flash:
    "Classic Flash games live on through Ruffle and Flashpoint Archive, all in one hub.",
  vscode:
    "Visual Studio Code is a free, lightweight code editor by Microsoft, released in 2015. It supports virtually every programming language with extensions, debugging, and integrated Git.",
  yukiCode:
    "A Monaco-powered code editor built into YukiOS, based on the same engine that runs Visual Studio Code.",
  jsDosApp:
    "JsDos is a JavaScript port of the DOSBox emulator, allowing classic DOS programs and games to run natively inside a web browser.",
  v86app:
    "v86 is an x86 emulator written in JavaScript by Fabian Hemmer, capable of booting full operating systems like Linux, Windows, and ReactOS directly inside the browser.",
  libreSprite:
    "LibreSprite is an open-source pixel art and animation editor, forked from the original free version of Aseprite. It's tailored for creating sprites, tilesets, and small animations.",
  officeApp:
    "Word processing, spreadsheets, and presentations without ever leaving your desktop.",
  appCreatorApp:
    "Build your own apps by pointing to a URL and adding them straight to the desktop.",
  kiwiIRC:
    "KiwiIRC is a free, web-based IRC client first released in 2011. It allows users to join classic Internet Relay Chat networks like Libera.Chat and OFTC directly from the browser.",
  slitherIO:
    "Slither.io is a 2016 multiplayer .io game by Steve Howse. Players control a snake that grows by eating glowing pellets while avoiding crashing into other players in a massive shared arena.",
  yorgIO:
    "Yorg.io is a 2018 multiplayer real-time strategy game by Tobias Springer. Players build defenses against waves of zombies while expanding their base across a procedurally generated map.",
  yorg3IO:
    "Yorg 3.io is the 2022 third entry in the Yorg series. It refines the base-building strategy of its predecessors with new units, improved visuals, and deeper progression.",
  pneumo: "A weird baldi mod.",
  three: "A weird baldi mod.",
  wheresBaldi:
    "Where's Baldi is a Baldi's Basics mod inspired by Where's Waldo, challenging players to find Baldi hidden in chaotic environments while avoiding his pursuit.",
  portal:
    "Portal is a puzzle-platformer game by Valve. Players use a portal gun to create interconnected portals on surfaces, solving spatial puzzles to escape the Aperture Science facility.",
  brotatoAllPain:
    "Brotato: All Pain No Gain + Abyssal Terrors is a hardcore mod for Brotato that dramatically increases difficulty with stronger enemies, limited resources, and new abyssal threats.",
  minusB:
    "Minus B is a number-based Baldi's Basics mod following the pattern of THREE and MINUS THREE, introducing negative number mechanics and increasingly impossible math challenges.",
  happyRoom:
    "Happy Room is a physics-based torture chamber simulator where players test various weapons and traps on ragdoll characters in a sandbox environment.",
  slimeRancherAlpha:
    "Slime Rancher Alpha is an early version of the farming simulation game, featuring core mechanics of vacuuming slimes, feeding them, and selling their plorts on the Far, Far Range.",
  ddlcPlus:
    "Doki Doki Literature Club Plus is an enhanced version of the psychological horror visual novel, featuring new side stories, gallery content, and quality of life improvements.",
  diepIO:
    "Diep.io is a 2016 multiplayer tank shooter .io game by Sidney de Vries. Players control tanks, shoot shapes to level up, and upgrade their stats and weapons in competitive arena battles.",
  subwaySurfersbarcelona:
    "Subway Surfers: Barcelona is a location-themed expansion set in the Spanish city, featuring Catalan architecture, Gaudi-inspired visuals, and new obstacles themed around Barcelona's landmarks.",
  subwaySurfersbeijing:
    "Subway Surfers: Beijing transports players to China's capital, with visuals inspired by the Great Wall, Forbidden City, and traditional Chinese architecture as the backdrop for endless running.",
  subwaySurfersberlin:
    "Subway Surfers: Berlin brings the endless runner to Germany's capital, featuring Brandenburg Gate, Berlin Wall imagery, and industrial aesthetics characteristic of the city.",
  subwaySurfersbuenosaires:
    "Subway Surfers: Buenos Aires takes players to Argentina's vibrant capital, with colorful streets, tango-inspired themes, and landmarks like the Obelisk and Casa Rosada.",
  subwaySurfershavana:
    "Subway Surfers: Havana explores the Cuban capital with vintage cars, colonial architecture, and tropical vibes throughout the endless running gameplay.",
  subwaySurfershouston:
    "Subway Surfers: Houston brings the action to Texas, featuring space center imagery, oil industry themes, and the distinctive urban sprawl of America's fourth-largest city.",
  subwaySurfersiceland:
    "Subway Surfers: Iceland transports players to the Nordic island nation, with glaciers, volcanoes, aurora borealis visuals, and rugged Nordic landscapes as the running backdrop.",
  subwaySurferslondon:
    "Subway Surfers: London features the iconic British capital with Big Ben, Tower Bridge, red phone booths, and double-decker buses throughout the endless running course.",
  subwaySurfersmexico:
    "Subway Surfers: Mexico celebrates Mexican culture with Day of the Dead imagery, colorful alebrijes, pyramids, and vibrant street art as players run through the endless course.",
  subwaySurfersmiami:
    "Subway Surfers: Miami brings the endless runner to Florida's coastal city, featuring Art Deco architecture, palm-lined streets, beach vibes, and pastel colors inspired by South Beach.",
  subwaySurfersneworeleans:
    "Subway Surfers: New Orleans captures the spirit of Louisiana with jazz themes, French Quarter architecture, Mardi Gras imagery, and swamp-inspired visuals throughout the gameplay.",
  subwaySurfersstpetersburg:
    "Subway Surfers: St Petersburg takes players to Russia's cultural capital, featuring Hermitage Museum-inspired architecture, canals, and imperial Russian aesthetics.",
  subwaySurferswinterholiday:
    "Subway Surfers: Winter Holiday is a seasonal expansion with snow-covered tracks, festive decorations, holiday-themed obstacles, and winter wonderland visuals.",
  subwaySurferszurich:
    "Subway Surfers: Zurich brings the endless runner to Switzerland's largest city, featuring Alpine scenery, European architecture, and clean urban design throughout the course.",
  feralHarbor:
    "Feral Harbor is a first-person shooter on a rain-soaked harbor at night. Players take five jobs against drones, hounds, robots, and sea-going dredgers across a full campaign.",
  angryBirds2:
    "Angry Birds 2 is a 2015 sequel by Rovio Entertainment. Players slingshot birds with spell cards and multi-stage levels to topple increasingly fortified pig structures across vibrant worlds.",
  deltaruneCh5:
    "Deltarune Chapters 1-5 is the episodic RPG by Toby Fox. Players guide Kris, Susie, and Ralsei through Dark Worlds blending bullet-hell combat, whimsical humor, and branching choices.",
  howToFish:
    "How To Fish is a quirky physics fishing game. Players cast, reel, and wrestle absurd catches with intentionally awkward controls that turn every bite into slapstick chaos.",
  paintTheTownRed:
    "Paint the Town Red is a chaotic voxel brawler by South East Games. Players fight through destructible arenas packed with enemies, using fists, blades, and environmental kills in sandbox carnage.",
  howToDateASleepParalysisDemon:
    "How to Date a Sleep Paralysis Demon is a 2025 horror dating sim by Sfour. Players navigate unsettling late-night encounters where flirtation blurs with psychological dread and surreal bedroom horror.",
  howToDateAnEntity:
    "How to Date an Entity is a companion horror visual novel by Sfour. Players form a tense relationship with an unknowable presence, balancing affection and fear through branching dialogue.",
  thkill:
    "UltraKill Webport is a browser port of Arsi Hakita Patala's 2020 ultraviolent FPS. Players descend through Hell as a blood-fueled machine, chaining stylish kills, parries, and movement tech for rank.",
  slenderina:
    "Slenderina: The Cellar is a 2016 horror game by DVloper. Players hunt for hidden objects in a creepy cellar while evading Slenderina, whose jumpscares punish hesitation and wandering.",
  sixSeconds:
    "60 Seconds! is a 2015 dark comedy survival game by Robot Gentleman. Players scavenge supplies in 60 seconds before the blast, then manage a bunker family's hunger, sanity, and random events.",
  aDifficultGameAboutClimbing:
    "A Difficult Game About Climbing is a 2024 physics climber by Pontypants. Players cling, swing, and drag a climber up a sheer rock face where precise grabs and one slip can erase minutes of progress.",
  adofai:
    "A Dance of Fire and Ice is a 2019 rhythm game by 7th Beat Games. Players keep two orbiting planets on a winding path, pressing in perfect time to the beat across deceptively simple one-button levels.",
  agesOfConflict:
    "Ages of Conflict is a minimalist strategy sandbox by JoySpark Games. Players watch AI nations expand and war across history, intervening to fund, betray, or reshape borders on a living world map.",
  amandaTheAdventurer:
    "Amanda the Adventurer is a 2023 horror adventure by MANGLEDmaw Games. Players watch eerie children's tapes starring Amanda and Wooly, solving puzzles as a friendly cartoon façade turns sinister.",
  antonblast:
    "Antonblast is a 2024 explosive platformer by Summitsphere. Players rampage as Dynamite Anton with destructive hammer swings, screen-shattering bosses, and chaotic, cartoon-fueled momentum.",
  antonblast64:
    "Antonblast 64 is a fan-made N64-style reimagining of Antonblast. Players blast through low-poly stages with retro platforming, chunky visuals, and the same hammer-wrecking chaos.",
  baldisBasicsBirthdayBash:
    "Baldi's Basics Birthday Bash is a 2019 party-themed remaster by Micah McGonigal. Players explore a birthday-decorated school collecting gifts while avoiding Baldi and his friends with new surprises.",
  beatblock:
    "Beatblock is a 2023 rhythm-platformer by Lapo. Players dash and attack to the beat, unlocking abilities and remixed tracks in a story-driven world synced to the soundtrack.",
  bendyAndTheInkMachine:
    "Bendy and the Ink Machine is a 2017 episodic horror by Joey Drew Studios. Players unravel an abandoned 1930s cartoon studio, sneaking past ink-corrupted creatures and solving environmental puzzles.",
  bitlife:
    "BitLife is a 2018 life simulation by Candywriter. Players live a full virtual life from birth to death, making choices about school, jobs, relationships, and crime that branch into wild outcomes.",
  blockBlast:
    "Block Blast is a 2022 block puzzle by Hungry Studio. Players drag colorful polyominoes onto a 10x10 grid to clear lines and combos in a satisfying, endlessly replayable high-score chase.",
  bloodmoney:
    "Bloodmoney is a dark clicker horror game. Players trade clicks for cash from a desperate character, where each upgrade reveals a more unsettling price behind the cheerful storefront.",
  boilNoodlesAtNight:
    "Boil Noodles at Night is a short horror walking sim. Players cook noodles alone in a quiet apartment as subtle dread builds through small, unnerving late-night details.",
  brotatoPawsNClaws:
    "Brotato: Paws & Claws is a 2024 content expansion for Brotato. Players pick new feline warriors, weapons, and mutating builds to survive escalating alien waves with chaotic auto-fire combat.",
  canary:
    "Canary is a narrative horror adventure. Players investigate an eerie mining town under a singing canary's warning, uncovering environmental storytelling and creeping atmospheric dread.",
  cheeseRolling:
    "Cheese Rolling is a physics racing party game. Players tumble down absurd hills chasing a rolling cheese wheel, bouncing off obstacles in hilarious, momentum-driven sprints.",
  classOf09:
    "Class of '09 is a 2021 visual novel by SBN3. Players navigate the cynical senior year of a high school outcast through acerbic dialogue choices and bleakly comic branching paths.",
  classOf09Flipside:
    "Class of '09: The Flipside is a 2023 spin-off by SBN3. Players see the story from new perspectives with additional routes, characters, and the series' signature deadpan, nihilistic humor.",
  classOf09ReUp:
    "Class of '09: The Re-Up is the 2023 remake and expansion by SBN3. Players revisit the anti-social high school saga with rewritten scenes, new endings, and expanded voice acting.",
  cookieClicker:
    "Cookie Clicker is a 2013 incremental game by Julien Orteil Thiennot. Players bake cookies by clicking and buying cursors, grandmas, and factories that endlessly multiply production into absurd scale.",
  cs: "CS is a browser port of Counter-Strike. Players join terrorists or counter-terrorists in tactical round-based shootouts, buying weapons and holding angles on classic maps.",
  cutTheRopeTimeTravel:
    "Cut the Rope: Time Travel is a 2013 physics puzzle by ZeptoLab. Players feed Om Nom across time periods, pairing two monsters' mouths with mirrored rope cuts and historical gadgets.",
  cutTheRopeHolidayGift:
    "Cut the Rope: Holiday Gift is a 2013 festive spin-off by ZeptoLab. Players slice ropes and pop bubbles to deliver candy through wintery, gift-wrapped puzzle boxes.",
  diceAMillion:
    "Dice A Million is a dice-driven roguelike. Players roll, reroll, and combine dice faces to build devastating combos against escalating odds and bosses.",
  driftHunters:
    "Drift Hunters is a 2021 drift racing game by Horsepower Games. Players tune cars and chain drifts across technical tracks, earning cash to upgrade engines and suspension.",
  fridayNightFunkin:
    "Friday Night Funkin' is a 2020 rhythm game by Ninjamuffin99. Players hit arrows in time to battle rivals for their girlfriend's approval across catchy, community-expanded weeks.",
  granny2:
    "Granny 2 is a 2019 horror sequel by DVloper. Players escape a larger, trap-filled house alongside Grandpa, solving puzzles while avoiding two keen-eared hunters over five days.",
  granny3:
    "Granny 3 is a 2021 horror entry by DVloper. Players infiltrate a locked mansion with Granny and Grandpa guarding twisting passages, secret rooms, and a moat-walled escape.",
  gta3: "Grand Theft Auto III is a 2001 open-world action game by Rockstar Games. Players rise through Liberty City's criminal underworld across a landmark 3D city that defined modern sandbox games.",
  justShapesAndBeats:
    "Just Shapes & Beats is a 2018 bullet-hell rhythm game by Berzerk Studio. Players dodge rhythmic barrages as a small shape, surviving set pieces choreographed to an energetic electronic soundtrack.",
  karlson:
    "Karlson is a parkour shooter by Dani. Players vault, wallrun, and dive through time-slowing arenas, blasting milk-obsessed enemies with fluid, physics-driven movement.",
  motoX3M:
    "Moto X3M is a 2016 physics platform racer by MadPuffers. Players race dirt bikes through obstacle courses, flipping and timing jumps while avoiding deadly traps.",
  oneShotWorldMachineEdition:
    "OneShot: World Machine Edition is the 2024 re-release by Future Cat. Players guide Niko to restore a dying sun in a meta puzzle adventure that reacts to the player's own desktop.",
  ovo: "OvO is a 2020 stickman platformer by Dedra Games. Players wall-jump, slide, and slam through tight trials with buttery movement and millisecond-precision time attacks.",
  ovo2: "OvO 2 is the sequel to the minimalist platformer. Players master expanded movesets and new hazards across larger, deviously designed speedrun gauntlets.",
  ovoDimensions:
    "OvO Dimensions is an expanded entry in the OvO series. Players warp across dimension-themed levels with new mechanics that remix the core parkour formula.",
  peakPort:
    "PEAK is a co-op climbing adventure by Landcrab. Players cooperate to scale a mysterious mountain together, managing stamina, routes, and rescues in a communicative ascent.",
  peoplePlayground:
    "People Playground is a 2019 ragdoll sandbox by mestiez. Players experiment with physics toys, contraptions, and weapons in a darkly comedic open-ended destruction lab.",
  pizzaTower:
    "Pizza Tower is a 2023 fast-paced platformer by Tour De Pizza. Players dash as Peppino Spaghetti through chaotic, Wario Land-inspired levels chaining combos and frantic escapes.",
  polyTrack:
    "PolyTrack is a low-poly racing game by Kodub. Players carve tight tracks, drift through minimalist mountains, and chase ghosts in a snappy, retro-styled time trial.",
  redBall4Vol2:
    "Red Ball 4 Vol. 2 is a level expansion by FDG Entertainment. Players guide the bouncy hero through new factories and caverns, squashing square foes with precision platforming.",
  redBall4Vol3:
    "Red Ball 4 Vol. 3 is the final volume by FDG Entertainment. Players tackle the toughest chapters in the Red Ball saga, mastering bosses and trap-filled gauntlets.",
  retroBowl:
    "Retro Bowl is a 2020 retro football game by New Star Games. Players coach and quarterback a Jaguar-esque team, managing rosters, drafts, and pixel-art playbooks.",
  runescape:
    "RuneScape is a long-running MMORPG by Jagex, first released in 2001. Players grind skills, quest, and trade in Gielinor's vast fantasy world now playable directly in the browser.",
  sprunki:
    "Sprunki is a music-creation drag-and-drop game inspired by Incredibox. Players layer vocal loops and beats to compose catchy tracks topped with playful horror-themed surprises.",
  srb22:
    "Sonic Robo Blast 2 v2.2 is a fan-made 3D Sonic platformer by STJr. Players sprint through retro-inspired zones with faithful Sonic momentum, mod support, and multiplayer races.",
  srb2Kart:
    "Sonic Robo Blast 2 Kart is a 2018 kart racer by STJr. Players drift through Sonic-themed circuits with classic kart combat, items, and a massive community track library.",
  theAdventuresOfSirKicksalot:
    "The Adventures of Sir Kicksalot is a retro action-platformer. Players kick foes and stomp through knightly dungeons with precise jumps and upgradeable boots.",
  theManFromTheWindow2:
    "The Man from the Window 2 is a horror sequel by Zed_Technician. Players hide from the looming window man by memorizing paths, checking hiding spots, and reacting under time pressure.",
  transmorpher2:
    "Transmorpher 2 is a puzzle-platformer by Enagames. Players morph a gelatinous alien through magnets, lasers, and switches to solve physics puzzles across labyrinthine levels.",
  transmorpher3:
    "Transmorpher 3 is the 2018 follow-up by Enagames. Players conquer larger biomes with new forms, tighter puzzles, and expanded sci-fi lab challenges.",
  untitledGooseGame:
    "Untitled Goose Game is a 2019 slapstick stealth game by House House. Players honk, steal, and prank a peaceful village as a horrible goose on a meticulously crafted to-do list.",
  vex: "Vex is a 2014 stickman platformer by Amazing Adam. Players wall-jump, climb, and dash through nine acts of brutal, checkpoint-driven obstacle courses.",
  vex2: "Vex 2 is the 2015 sequel by Amazing Adam. Players tackle deadlier acts with new traps, tighter routing, and the same ultra-responsive parkour precision.",
  vex3: "Vex 3 is the 2016 third entry by Amazing Adam. Players unlock skins and negotiate razor-filled labs with running, sliding, and ziplining challenges.",
  vex3Xmas:
    "Vex 3 Xmas is a festive reskin of Vex 3. Players conquer winter-themed acts with snow, lights, and seasonal traps over the classic hardcore platforming.",
  vex4: "Vex 4 is a 2018 entry by Amazing Adam. Players race through nine expanded acts with checkpoints, hard modes, and fresh movement puzzles.",
  vex5: "Vex 5 is a 2019 chapter by Amazing Adam. Players navigate industrial labs with grappling hooks, boost pads, and the series' punishing precision.",
  vex6: "Vex 6 is a 2020 sequel by Amazing Adam. Players wall-run and swim through nine acts with blood trails, ghosts, and daily challenges.",
  vex7: "Vex 7 is a 2021 installment by Amazing Adam. Players conquer tower-themed acts with zip-lines, warps, and sharply tuned parkour tech.",
  vex8: "Vex 8 is the 2023 latest entry by Amazing Adam. Players scale the tallest tower yet with new mechanics, community levels, and relentless checkpoint gauntlets.",
  vexChallenges:
    "Vex Challenges is a challenge-mode spin-off. Players chase medals on curated hard levels with time attacks and no-checkpoint runs.",
  vexX3m:
    "Vex X3M is a motorbike adaptation by Amazing Adam. Players ride and flip through Vex-style gauntlets with bike physics layered onto brutal platforming.",
  vexX3m2:
    "Vex X3M 2 is the sequel motorbike platformer. Players stunt through larger, deadlier tracks with new bikes, tricks, and stage mechanics.",
  webFishing:
    "WebFishing is a 2024 cozy multiplayer fishing game by lamedeveloper. Players fish, explore, and idle with friends on a charming island filled with props and cats.",
  whileTrueLearn:
    "while True: learn() is a 2018 puzzle sim by Luden.io. Players code visual machine-learning pipelines to solve cat-recognition tasks while juggling startup life.",
  wizardHult:
    "Wizard Hult is a short dungeon action game. Players cast spells and cleave through monster-filled rooms as a wandering wizard clearing cursed halls.",
  worldBox:
    "WorldBox is a 2012 god sandbox by Maxim Karpenko. Players spawn kingdoms, disasters, and creatures on a pixel world and watch civilizations rise or burn.",
  yourOnlyMoveIsHustle:
    "Your Only Move Is HUSTLE is a 2023 turn-based fighter by Ivy Sly. Players choreograph seconds-long brawls frame by frame, then execute flawlessly timed super-powered strings.",
  zuma: "Zuma is a 2003 ball-matching puzzler by PopCap Games. Players fire colored spheres from a stone frog to clear spiraling chains before they reach the skull.",
  miside:
    "MiSide is a 2024 horror adventure by AIHASTO. Players are pulled into a sweet life sim with the clingy Mita, where cozy routines curdle into reality-bending, meta horror.",
};
