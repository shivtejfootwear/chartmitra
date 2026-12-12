// Khel Mela catalog: 100 games. top = popularity order (1 = shown first). play = playable now.
window.KM_CATS = [
  { id: 'ball', name: 'Ball Games', c: ['#FF8A7A', '#C2392B'] },
  { id: 'race', name: 'Racing', c: ['#FF7BE3', '#A0208A'] },
  { id: 'city', name: 'City Life', c: ['#8FBFFF', '#2F5FB3'] },
  { id: 'obby', name: 'Adventure', c: ['#9EE07A', '#3F8A23'] },
  { id: 'fight', name: 'Action', c: ['#FFC24D', '#B36F00'] },
  { id: 'puzzle', name: 'Puzzle', c: ['#6FEAD0', '#1F9C88'] },
  { id: 'board', name: 'Board', c: ['#D2B0FF', '#7446C9'] },
  { id: 'arcade', name: 'Arcade', c: ['#FFE066', '#B8941A'] },
  { id: 'sim', name: 'Tycoon', c: ['#9EE8FF', '#2B8FB3'] },
  { id: 'mystery', name: 'Mystery', c: ['#C3B3FF', '#5B45B3'] }
];
(function () {
  // [id, name, cat, motif, top, playable]
  const L = [
    ['ludo', 'Ludo Mela', 'board', 'ludo', 1, 1],
    ['cricket', 'Gully Cricket', 'ball', 'bat', 2, 1],
    ['blocks', 'Rangoli Blocks', 'puzzle', 'blocks', 3, 1],
    ['metro', 'Metro Dash', 'arcade', 'train', 4, 1],
    ['arrow', 'Arrow Mela', 'puzzle', 'arrow', 5, 1],
    ['neon', 'Neon City Drive', 'race', 'neon', 6, 1],
    ['penalty', 'Penalty King', 'ball', 'goal', 7, 1],
    ['stack', 'Stack Tower', 'arcade', 'stack', 8, 1],
    ['superover', 'Super Over', 'ball', 'bat', 0], ['football', 'Street Football', 'ball', 'football', 0], ['basket', 'Basket Shot', 'ball', 'basketball', 0],
    ['volley', 'Volley Beach', 'ball', 'volleyball', 0], ['hockey', 'Hockey Strike', 'ball', 'hockey', 0], ['bowling', 'Bowling Night', 'ball', 'bowling', 0],
    ['golf', 'Mini Golf', 'ball', 'golf', 0], ['pool', 'Pool Pro', 'ball', 'pool', 0],
    ['highway', 'Highway Rush', 'race', 'car', 0], ['rickshaw', 'Rickshaw Run', 'race', 'rickshaw', 0], ['bike', 'Bike Stunt', 'race', 'bike', 0],
    ['truck', 'Truck India', 'race', 'truck', 0], ['drift', 'Drift King', 'race', 'car', 0], ['kart', 'Kart Mela', 'race', 'car', 0],
    ['bus', 'Bus Driver', 'race', 'bus', 0], ['taxi', 'Taxi Mumbai', 'race', 'car', 0], ['jeep', 'Jeep Off-Road', 'race', 'car', 0],
    ['town', 'Town Life', 'city', 'house', 0], ['dreamhouse', 'Dream House', 'city', 'house', 0], ['chai', 'Chai Tycoon', 'city', 'cup', 0],
    ['restaurant', 'Restaurant Rush', 'city', 'plate', 0], ['school', 'School Days', 'city', 'book', 0], ['hospital', 'Hospital Hero', 'city', 'cross', 0],
    ['police', 'Police Patrol', 'city', 'badge', 0], ['fire', 'Fire Rescue', 'city', 'fire', 0], ['farmvillage', 'Farm Village', 'city', 'barn', 0], ['pets', 'Pet World', 'city', 'paw', 0],
    ['skyobby', 'Sky Obby', 'obby', 'stairs', 0], ['lava', 'Lava Jump', 'obby', 'lava', 0], ['jungle', 'Jungle Dash', 'obby', 'leaf', 0],
    ['ninja', 'Ninja Parkour', 'obby', 'star', 0], ['treasure', 'Treasure Island', 'obby', 'chest', 0], ['cave', 'Cave Explorer', 'obby', 'mountain', 0],
    ['towerclimb', 'Tower Climb', 'obby', 'tower', 0], ['rope', 'Rope Swing', 'obby', 'rope', 0], ['pirate', 'Pirate Bay', 'obby', 'ship', 0], ['space', 'Space Escape', 'obby', 'rocket', 0],
    ['kabaddi', 'Kabaddi Clash', 'fight', 'fist', 0], ['wrestling', 'Wrestling Arena', 'fight', 'belt', 0], ['boxing', 'Boxing Champ', 'fight', 'glove', 0],
    ['sword', 'Sword Duel', 'fight', 'sword', 0], ['tank', 'Tank Battle', 'fight', 'tank', 0], ['robot', 'Robot Fight', 'fight', 'robot', 0],
    ['paintball', 'Paintball Wars', 'fight', 'splat', 0], ['snowball', 'Snowball Fight', 'fight', 'snow', 0], ['arena', 'Arena Brawl', 'fight', 'shield', 0], ['laser', 'Laser Tag', 'fight', 'bolt', 0],
    ['merge', 'Number Merge', 'puzzle', 'num', 0], ['word', 'Word Mela', 'puzzle', 'letter', 0], ['jigsaw', 'Jigsaw India', 'puzzle', 'piece', 0],
    ['sudoku', 'Sudoku', 'puzzle', 'grid', 0], ['colorsort', 'Color Sort', 'puzzle', 'tubes', 0], ['pipes', 'Pipe Connect', 'puzzle', 'pipe', 0],
    ['laddoo', 'Laddoo Match', 'puzzle', 'laddoo', 0], ['brain', 'Brain Test', 'puzzle', 'brain', 0],
    ['carrom', 'Carrom Pro', 'board', 'carrom', 0], ['chess', 'Chess Master', 'board', 'knight', 0], ['snakes', 'Saap Seedhi', 'board', 'ladder', 0],
    ['tictactoe', 'Tic Tac Toe', 'board', 'ttt', 0], ['checkers', 'Checkers', 'board', 'disc', 0], ['dominoes', 'Dominoes', 'board', 'domino', 0],
    ['solitaire', 'Solitaire', 'board', 'cards', 0], ['colorcards', 'Color Cards', 'board', 'cards', 0], ['vyapar', 'Vyapar Board', 'board', 'dice', 0],
    ['kite', 'Kite Flyer', 'arcade', 'kite', 0], ['fruit', 'Fruit Slice', 'arcade', 'fruit', 0], ['bubble', 'Bubble Pop', 'arcade', 'bubbles', 0],
    ['helix', 'Helix Drop', 'arcade', 'helix', 0], ['balloon', 'Balloon Pop', 'arcade', 'balloon', 0], ['dart', 'Dart Hit', 'arcade', 'dart', 0],
    ['snake', 'Snake Classic', 'arcade', 'snake', 0], ['brick', 'Brick Breaker', 'arcade', 'brick', 0],
    ['shop', 'Shop Tycoon', 'sim', 'shop', 0], ['cricketmgr', 'Cricket Manager', 'sim', 'clipboard', 0], ['farm', 'Farm Tycoon', 'sim', 'barn', 0],
    ['citybuilder', 'City Builder', 'sim', 'city', 0], ['train', 'Train Simulator', 'sim', 'train', 0], ['plane', 'Plane Pilot', 'sim', 'plane', 0],
    ['crane', 'Crane Builder', 'sim', 'crane', 0], ['fishing', 'Fishing Life', 'sim', 'fish', 0], ['mining', 'Mining Tycoon', 'sim', 'pick', 0], ['rasoi', 'Rasoi Master', 'sim', 'pot', 0],
    ['haveli', 'Haunted Haveli', 'mystery', 'ghost', 0], ['mansion', 'Mystery Mansion', 'mystery', 'mansion', 0], ['escape', 'Escape Room', 'mystery', 'key', 0],
    ['nightwatch', 'Night Watch', 'mystery', 'moon', 0], ['zombie', 'Zombie Run', 'mystery', 'hand', 0], ['detective', 'Detective Case', 'mystery', 'glass', 0],
    ['hideseek', 'Hide and Seek', 'mystery', 'eye', 0], ['ghosthunt', 'Ghost Hunt', 'mystery', 'ghost', 0], ['maze', 'Dark Maze', 'mystery', 'maze', 0], ['survive', 'Survive Night', 'mystery', 'torch', 0]
  ];
  const cat = {}; window.KM_CATS.forEach((c) => { cat[c.id] = c; });
  window.KM_GAMES = L.map((r, i) => {
    const c = cat[r[2]];
    // vary the two colours a little per game so logos are not identical
    const k = (i * 37) % 7 / 10 - 0.3;
    return { id: r[0], name: r[1], cat: r[2], motif: r[3], top: r[4] || 0, play: !!r[5], c1: c.c[0], c2: c.c[1], tint: k };
  });
})();
