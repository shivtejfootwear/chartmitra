// Real furniture inside the buildings - Kenney Furniture Kit (CC0 1.0, www.kenney.nl), 140 models.
// Each room type gets a layout; W.buildInteriors calls dress() after it has built the shell.
(function () {
  const NP = window.NCProps; if (!NP) return;
  const S = 1.85;                                   // Kenney kit units -> metres
  const D = Math.PI / 180;
  // [model, x, z, yawDeg, scale, solid?]  - x/z are metres from the room centre, room is 20 x 14, door on +z
  const L = {
    home: [['bedDouble', -7, -4.4, 180, 1, 1], ['cabinetBedDrawerTable', -4.8, -5.4, 180], ['lampRoundTable', -4.8, -5.4, 0, 0.7],
      ['bookcaseClosedWide', -9.2, 0.6, 90, 1, 1], ['rugRectangle', 2.5, -1.5, 0, 1.3], ['loungeSofa', 2.5, 1.2, 180, 1, 1],
      ['tableCoffee', 2.5, -1.4, 0], ['cabinetTelevision', 2.5, -4.6, 0, 1, 1], ['televisionModern', 2.5, -4.6, 0, 0.9],
      ['kitchenCabinet', 7.2, -6, 0], ['kitchenSink', 8.6, -6, 0], ['kitchenStove', 6, -6, 0], ['kitchenFridge', 9.2, -4.2, -90, 1, 1],
      ['kitchenMicrowave', 7.2, -6, 0, 0.6], ['table', 7, -0.6, 0, 1, 1], ['chair', 5.6, -0.6, 90], ['chair', 8.4, -0.6, -90],
      ['pottedPlant', -9, -6, 0], ['lampRoundFloor', 0.2, 1.6, 0], ['rugDoormat', 0, 6.2, 0], ['trashcan', 9.3, -1.8, 0]],
    hut: [['bedSingle', -7.4, -4.6, 180, 1, 1], ['cabinetBedDrawer', -5.2, -5.6, 180], ['lampRoundTable', -5.2, -5.6, 0, 0.7],
      ['bookcaseOpen', -9.2, -1, 90, 1, 1], ['table', 2, -2, 0, 1, 1], ['chair', 0.6, -2, 90], ['chair', 3.4, -2, -90],
      ['kitchenStove', 7.6, -6, 0], ['kitchenSink', 9, -6, 0], ['cardboardBoxClosed', 8.6, 2, 20], ['cardboardBoxOpen', 7.4, 3.2, -15],
      ['rugRound', 2, 1.6, 0, 1.2], ['radio', -9, 2, 90, 0.9], ['plantSmall2', 9.2, -2, 0]],
    cabin: [['bedBunk', -7.6, -4.4, 180, 1, 1], ['bookcaseClosed', -9.2, 0, 90, 1, 1], ['tableCrossCloth', 2.4, -2.4, 0, 1, 1],
      ['chairRounded', 0.9, -2.4, 90], ['chairRounded', 3.9, -2.4, -90], ['loungeChairRelax', 6.6, 1.6, 150, 1, 1],
      ['kitchenCabinet', 8, -6, 0], ['kitchenSink', 9.4, -6, 0], ['lampRoundFloor', 5, 2.6, 0], ['rugRounded', 2.4, 1.8, 0, 1.2],
      ['books', -9.1, 1.4, 90, 0.9], ['pottedPlant', 9.2, 2.4, 0]],
    room: [['bedDouble', -6.6, -4.2, 180, 1.05, 1], ['cabinetBedDrawerTable', -4.2, -5.4, 180], ['cabinetBedDrawerTable', -9, -5.4, 180],
      ['lampSquareTable', -4.2, -5.4, 0, 0.7], ['lampSquareTable', -9, -5.4, 0, 0.7], ['rugRectangle', -6.6, -1.4, 0, 1.4],
      ['loungeDesignSofa', 3.4, 1.4, 180, 1, 1], ['tableCoffeeGlass', 3.4, -1.2, 0], ['cabinetTelevisionDoors', 3.4, -4.8, 0, 1, 1],
      ['televisionModern', 3.4, -4.8, 0], ['deskCorner', 8.6, -4.4, -90, 1, 1], ['chairDesk', 7.4, -3.4, -70], ['laptop', 8.6, -4.4, -90, 0.8],
      ['pottedPlant', 9.2, 2.6, 0], ['lampRoundFloor', 0.4, 2, 0], ['bathroomMirror', -9.3, 3, 90, 1]],
    hotel: [['loungeDesignSofaCorner', -6.4, 1.6, 0, 1.1, 1], ['loungeChair', -2.6, 2.4, -120, 1, 1], ['tableCoffeeGlassSquare', -4.6, 0.6, 0],
      ['loungeSofaLong', 6.6, 2.2, 180, 1, 1], ['tableCoffee', 6.6, 0.2, 0], ['pottedPlant', -9.2, -5.6, 0, 1.3],
      ['pottedPlant', 9.2, -5.6, 0, 1.3], ['pottedPlant', 9.2, 5.4, 0, 1.3], ['bookcaseOpenLow', -9.2, -2.4, 90, 1, 1],
      ['lampRoundFloor', -8.6, 3.6, 0], ['lampRoundFloor', 8.6, 3.6, 0], ['sideTable', 1.4, 2.6, 0], ['rugRound', 0, 1.4, 0, 1.6],
      ['coatRackStanding', 8.8, 1.2, 0]],
    shop: [['kitchenBar', -1.6, 3.4, 0, 1, 1], ['kitchenBarEnd', 0.9, 3.4, 0, 1, 1], ['kitchenBarEnd', -4.1, 3.4, 180, 1, 1],
      ['computerScreen', -1.6, 3.1, 180, 0.8], ['kitchenCoffeeMachine', 0.2, 3.2, 180, 0.8], ['stoolBar', -1.6, 1.8, 0],
      ['stoolBar', -3.2, 1.8, 0], ['cardboardBoxClosed', 8.4, 3.6, 12], ['cardboardBoxOpen', 7.2, 4.4, -22],
      ['cardboardBoxClosed', 8.9, 4.8, 40], ['trashcan', 9.3, 1, 0], ['bookcaseOpen', -9.2, -3, 90, 1, 1], ['pottedPlant', 9.2, -6, 0],
      ['rugDoormat', 0, 6.2, 0]],
    office: [['desk', -6.4, -3.4, 0, 1, 1], ['chairDesk', -6.4, -1.9, 180], ['computerScreen', -6.4, -3.8, 0, 0.9],
      ['computerKeyboard', -6.4, -3, 0, 0.9], ['computerMouse', -5.4, -3, 0, 0.9], ['desk', -1.2, -3.4, 0, 1, 1],
      ['chairDesk', -1.2, -1.9, 180], ['computerScreen', -1.2, -3.8, 0, 0.9], ['laptop', 4, -3.4, 0, 0.9], ['desk', 4, -3.4, 0, 1, 1],
      ['chairDesk', 4, -1.9, 180], ['bookcaseClosedWide', -9.2, 2, 90, 1, 1], ['bookcaseOpen', 9.2, -4, -90, 1, 1],
      ['tableCoffeeSquare', 7, 3, 0], ['loungeSofa', 7, 4.8, 180, 1, 1], ['pottedPlant', 9.2, 5.4, 0], ['trashcan', -8.6, -5.4, 0], ['rugRectangle', 7, 4, 0, 1.3]],
    club: [['kitchenBar', 6.4, -4.4, 0, 1, 1], ['kitchenBarEnd', 8.9, -4.4, 0, 1, 1], ['kitchenBarEnd', 3.9, -4.4, 180, 1, 1],
      ['stoolBar', 6.4, -2.8, 0], ['stoolBar', 4.8, -2.8, 0], ['stoolBar', 8, -2.8, 0], ['speaker', -9, -5.6, 30, 1.4, 1],
      ['speaker', 9, 5.4, -150, 1.4, 1], ['speakerSmall', -9, 4.6, 60, 1.2], ['loungeDesignSofaCorner', -6.6, 2.6, 0, 1, 1],
      ['tableCoffeeGlass', -4.6, 1.2, 0], ['radio', 0, -6, 0, 1.1]],
    bar: [['kitchenBar', -2, -4.6, 0, 1, 1], ['kitchenBar', -4.5, -4.6, 0, 1, 1], ['kitchenBarEnd', 0.5, -4.6, 0, 1, 1],
      ['kitchenBarEnd', -7, -4.6, 180, 1, 1], ['stoolBar', -1.4, -3, 0], ['stoolBar', -3.2, -3, 0], ['stoolBar', -5, -3, 0],
      ['stoolBarSquare', -6.6, -3, 0], ['tableRound', 5, -1.4, 0, 1, 1], ['chairCushion', 3.6, -1.4, 90], ['chairCushion', 6.4, -1.4, -90],
      ['tableRound', 5, 3, 0, 1, 1], ['chairCushion', 3.6, 3, 90], ['chairCushion', 6.4, 3, -90], ['radio', -8.9, -1, 90],
      ['bookcaseClosed', -9.2, 2.6, 90, 1, 1], ['trashcan', 9.2, -5.6, 0]],
    gym: [['benchCushion', -6, -2, 0, 1.1, 1], ['benchCushion', -2, -2, 0, 1.1, 1], ['benchCushionLow', 2.4, -2, 0, 1.1, 1],
      ['bathroomMirror', -9.3, -5, 90, 1.6], ['bathroomMirror', -9.3, 0, 90, 1.6], ['speaker', 9, -5.6, -140, 1.2],
      ['trashcan', 9.2, 1, 0], ['bench', 7, 4.4, 0, 1.1, 1], ['washerDryerStacked', 9, 5.2, -90, 1, 1], ['pottedPlant', -9, 5.4, 0]],
    hospital: [['bedSingle', -7.4, -4.4, 180, 1, 1], ['bedSingle', -2.6, -4.4, 180, 1, 1], ['bedSingle', 2.2, -4.4, 180, 1, 1],
      ['sideTableDrawers', -5, -5.2, 0], ['sideTableDrawers', -0.2, -5.2, 0], ['sideTableDrawers', 4.6, -5.2, 0],
      ['bathroomSinkSquare', 9.2, -5.4, -90], ['chair', -7.4, -1.4, 0], ['chair', -2.6, -1.4, 0], ['bench', 5.6, 4.6, 180, 1.1, 1],
      ['bench', 8.2, 4.6, 180, 1.1, 1], ['trashcan', 9.3, 1.6, 0], ['pottedPlant', -9.2, 4.6, 0], ['computerScreen', 9, -2.6, -90, 0.8]],
    gunshop: [['kitchenBar', 1, 1.6, 0, 1, 1], ['kitchenBarEnd', 3.5, 1.6, 0, 1, 1], ['kitchenBarEnd', -1.5, 1.6, 180, 1, 1],
      ['computerScreen', 1, 1.3, 180, 0.8], ['bookcaseClosedDoors', -9.2, -3, 90, 1, 1], ['bookcaseClosedDoors', -9.2, 0.6, 90, 1, 1],
      ['cardboardBoxClosed', 8.4, 4, 18], ['cardboardBoxClosed', 7.3, 5, -25], ['cardboardBoxOpen', 8.9, 2.6, 8],
      ['trashcan', 9.3, -1, 0], ['bench', 6, -5.4, 0, 1, 1]],
    clothes: [['coatRackStanding', -8.6, -4.6, 0, 1.2, 1], ['coatRackStanding', -8.6, -1, 0, 1.2, 1], ['coatRackStanding', 8.6, -4.6, 0, 1.2, 1],
      ['bathroomMirror', -9.3, 3, 90, 1.6], ['bathroomMirror', 9.3, 3, -90, 1.6], ['benchCushionLow', 0, 2.6, 0, 1.2, 1],
      ['bookcaseOpenLow', 4, -5.6, 0, 1, 1], ['bookcaseOpenLow', 0, -5.6, 0, 1, 1], ['rugSquare', 0, 0.4, 0, 1.5],
      ['pottedPlant', 9.2, 5.4, 0], ['kitchenBar', -4, -5.4, 0, 1, 1]],
    terminal: [['bench', -6, 1, 0, 1.2, 1], ['bench', -3, 1, 0, 1.2, 1], ['bench', 3, 1, 0, 1.2, 1], ['bench', 6, 1, 0, 1.2, 1],
      ['bench', -6, 4, 180, 1.2, 1], ['bench', -3, 4, 180, 1.2, 1], ['trashcan', 0, 2.6, 0], ['trashcan', 9.2, 4.6, 0],
      ['pottedPlant', -9.2, -5.6, 0, 1.3], ['pottedPlant', 9.2, -5.6, 0, 1.3], ['computerScreen', -8.8, -2, 90],
      ['computerScreen', 8.8, -2, -90], ['cardboardBoxClosed', 7.6, -4.4, 15]],
  };
  const F = {};
  F.dress = function (m, type, ox, oz, cols) {
    const list = L[type]; if (!list) return 0; let n = 0;
    list.forEach((q) => {
      const key = 'fn_' + q[0]; if (!NP.has(key)) return;
      const s = S * (q[4] == null ? 1 : q[4]), yaw = (q[3] || 0) * D;
      if (NP.into(m, key, ox + q[1], 0.02, oz + q[2], yaw, s)) {
        n++;
        if (q[5]) { const sz = NP.size(key) || [1, 1, 1], c = Math.abs(Math.cos(yaw)), si = Math.abs(Math.sin(yaw));
          const hw = (sz[0] * c + sz[2] * si) * s / 2 * 0.9, hd = (sz[0] * si + sz[2] * c) * s / 2 * 0.9;
          cols.push([q[1] - hw, q[2] - hd, q[1] + hw, q[2] + hd]); }
      }
    });
    return n;
  };
  F.types = Object.keys(L);
  window.NCFurn = F;
})();
