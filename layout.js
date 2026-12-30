window.buildKitchen = function (studio) {
  const { THREE, design, materials, box, cylinder, tube, module, text, dimension } = studio;
  window.prepareCabinetStyle(studio);
  const x = -183.2;
  const recessStart = 508;
  const recessEnd = 1524;
  const fittingGap = 5;
  const slabStart = recessStart + fittingGap;
  const slabEnd = recessEnd - fittingGap;
  const slabLength = slabEnd - slabStart;
  const filler = (slabLength - 900) / 2;
  const d = slabStart + filler;
  const sinkCenter = d + 450;
  const fixture = window.createWorkstationSink(studio);
  const sinkRear = 116.8 - fixture.dimensions.frontToBack / 2;
  const sinkStart = sinkCenter - fixture.dimensions.length / 2;
  const cutoutRear = sinkRear + 13;
  const cutoutFront = cutoutRear + fixture.cutout.frontToBack;
  const cutoutStart = sinkStart + 13;
  const cutoutEnd = cutoutStart + fixture.cutout.length;
  const sink = module(design, {
    name: '900 mm sink base / window side',
    size: '900 mm base / 1006 x 620 x 30 mm fitted slab / 900 mm counter height',
    note: '30 x 18 x 9 inch workstation sink in a 900 mm base with a 100 mm corner stile and two nominal 400 mm fronts. The stile keeps the doors clear of the fitted corner return. Sink details and cutout remain provisional.',
    bounds: [-193.2, slabStart, 0, 1040, slabLength, 1320],
    cabinet: true
  });

  box(sink, 'Recessed moisture-resistant plinth', x + 70, slabStart + 18, 0, 470, slabLength - 18, 150, 'black');
  box(sink, 'Sink cabinet back', x, d, 150, 18, 900, 720, 'cabinetInterior');
  box(sink, 'Sink cabinet end panel 1', x + 18, d, 150, 562, 18, 720, 'cabinetWood');
  box(sink, 'Sink cabinet end panel 2', x + 18, d + 882, 150, 562, 18, 720, 'cabinetWood');
  box(sink, 'Sink cabinet bottom', x + 18, d + 18, 150, 562, 864, 18, 'cabinetInterior');
  studio.routedRectPanel(sink, 'Sink support rail LED', {
    x: x + 550, d: d + 18, y: 830, w: 30, depth: 864, h: 40
  }, { x: x + 558, d: d + 40, w: 10, depth: 820 });
  box(sink, 'Back top support rail', x + 18, d + 18, 830, 50, 864, 40, 'cabinetInterior');
  const sinkCornerStile = 100;
  const sinkDoorWidth = 400;
  box(sink, 'Sink corner clearance stile', x + 580, d, 153, 20, sinkCornerStile, 714, 'cabinetWood');
  box(sink, 'Sink corner hinge mounting return', x + 550, d + sinkCornerStile - 18,
    168, 30, 18, 662, 'cabinetInterior');
  [0, 1].forEach(index => {
    const pivot = new THREE.Group();
    pivot.name = 'Sink cabinet hinge ' + (index + 1);
    const hingeD = index ? d + 900 : d + sinkCornerStile;
    const start = index ? -sinkDoorWidth + 2 : 2;
    pivot.position.set(x + 600, 0, -hingeD);
    sink.add(pivot);
    box(pivot, 'Sink door ' + (index + 1), -20, start, 153, 20, sinkDoorWidth - 4, 714, 'cabinetWood');
    box(pivot, 'Sink recessed finger pull ' + (index + 1), 0,
      start + (sinkDoorWidth - 4 - 166) / 2, 848, 2, 166, 4, 'black');
    studio.registerCabinetDoor(pivot, (index ? 1 : -1) * Math.PI * 70 / 180);
  });
  [slabStart, d + 900].forEach((fd, index) => {
    box(sink, 'Scribed side filler ' + (index + 1), x + 580, fd, 153, 20, filler, 714, 'cabinetWood');
  });
  [slabStart, slabEnd - 18].forEach((fd, index) => {
    box(sink, 'Slab end support ' + (index + 1), x + 18, fd, 150, 562, 18, 720, 'cabinetWood');
  });

  // Four worktop sections leave a real opening rather than covering the sink bowl.
  box(sink, 'Worktop back strip', -193.2, slabStart, 870, cutoutRear + 193.2, slabLength, 30, 'stone');
  box(sink, 'Worktop front strip', cutoutFront, slabStart, 870, 426.8 - cutoutFront, slabLength, 30, 'stone');
  box(sink, 'Worktop end 1', cutoutRear, slabStart, 870, fixture.cutout.frontToBack, cutoutStart - slabStart, 30, 'stone');
  box(sink, 'Worktop end 2', cutoutRear, cutoutEnd, 870, fixture.cutout.frontToBack, slabEnd - cutoutEnd, 30, 'stone');
  fixture.group.position.set(sinkRear, 903, -sinkStart);
  sink.add(fixture.group);
  studio.sinkFixture = fixture;
  window.addKitchenFaucetInteraction(studio, fixture);
  text('WORKSTATION SINK / 30 x 18 x 9 in', 140, sinkCenter, 1410, 730);
  dimension(510, d, 510, d + 900, 40, '900 mm module');
  dimension(510, slabStart, 510, slabEnd, 930, '1006 mm fitted slab');
  window.buildCookingZone(studio, {
    sinkFrontX: 426.8, sinkSlabStartD: slabStart, height: 900, thickness: 30
  });

  materials.windowFrame = new THREE.MeshStandardMaterial({
    name: 'Graphite aluminium', color: 0x384e49, roughness: 0.48, metalness: 0.45
  });
  materials.windowGlass = new THREE.MeshStandardMaterial({
    name: 'Clear window glazing', color: 0xb9dce2, transparent: true, opacity: 0.25,
    roughness: 0.12, metalness: 0.1, depthWrite: false
  });
  const windowUnit = module(design, {
    name: 'Two-track sliding window',
    size: '991 W x 889 H mm / existing opening',
    note: 'Graphite aluminium frame starts flush at the exterior wall edge. Two glazed sashes slide within the existing opening, away from the tap. No wall opening changed.',
    bounds: [-254, 508, 1041.4, 48, 990.6, 889],
    opening: 'window'
  });
  windowUnit.position.x = -50.8;
  box(windowUnit, 'Window frame - near jamb', -203.2, 508, 1041.4, 40, 30, 889, 'windowFrame');
  box(windowUnit, 'Window frame - far jamb', -203.2, 1468.6, 1041.4, 40, 30, 889, 'windowFrame');
  box(windowUnit, 'Window frame - sill track', -203.2, 538, 1041.4, 40, 930.6, 30, 'windowFrame');
  box(windowUnit, 'Window frame - head track', -203.2, 538, 1900.4, 40, 930.6, 30, 'windowFrame');
  const sashes = [];
  [[-199.2, 538, 18], [-179.2, 988.3, 14]].forEach(([sx, sd, thickness], index) => {
    const name = 'Sliding sash ' + (index + 1);
    const sash = new THREE.Group();
    sash.name = name;
    windowUnit.add(sash);
    sashes.push(sash);
    box(sash, name + ' - stile 1', sx, sd, 1071.4, thickness, 20, 829, 'windowFrame');
    box(sash, name + ' - stile 2', sx, sd + 460.3, 1071.4, thickness, 20, 829, 'windowFrame');
    box(sash, name + ' - bottom rail', sx, sd + 20, 1071.4, thickness, 440.3, 20, 'windowFrame');
    box(sash, name + ' - top rail', sx, sd + 20, 1880.4, thickness, 440.3, 20, 'windowFrame');
    const pane = box(sash, name + ' - glass', sx + 5, sd + 20, 1091.4, 4, 440.3, 789, 'windowGlass');
    pane.castShadow = false;
  });
  box(sashes[1], 'Window latch', -165.2, 1000, 1440, 10, 12, 80, 'black');
  let windowOpen = false;
  const windowButton = document.getElementById('window-toggle');
  const windowAction = studio.registerAction(windowUnit, {
    id: 'window', label: 'Sliding window',
    getOpen: () => windowOpen,
    setOpen: (open, immediate = false) => {
      windowOpen = open;
      studio.moveTo(sashes[1].position, 'z', open ? 450.3 : 0, immediate);
      windowButton.textContent = open ? 'Close sliding window' : 'Open sliding window';
      windowButton.setAttribute('aria-pressed', String(open));
    }
  });
  windowButton.onclick = windowAction.toggle;
  studio.slidingWindow = { sashes, action: windowAction };

  const entrancePlaneX = -254;
  const doorOffsetX = entrancePlaneX + 40;
  const doorUnit = module(design, {
    name: 'Inward-opening kitchen door',
    size: '635 W x 1930 H mm opening / 565 mm leaf',
    note: 'Frame starts flush with the front edge of the existing entrance, not recessed at the inner wall face. Inward swing, hinged away from the window. 575 mm between jambs; original opening retained.',
    bounds: [doorOffsetX - 55, 1524, 0, 660, 635, 1930.4],
    opening: 'door'
  });
  doorUnit.position.x = doorOffsetX;
  box(doorUnit, 'Door frame - window-side jamb', -40, 1524, 0, 40, 30, 1930.4, 'oak');
  box(doorUnit, 'Door frame - hinge-side jamb', -40, 2129, 0, 40, 30, 1930.4, 'oak');
  box(doorUnit, 'Door frame - head', -40, 1554, 1900.4, 40, 575, 30, 'oak');
  const doorPivot = new THREE.Group();
  doorPivot.name = 'Door hinge - inward swing, away from sink';
  doorPivot.position.set(-3, 0, -2124);
  doorUnit.add(doorPivot);
  box(doorPivot, 'Oak door leaf', -35, -565, 10, 35, 565, 1885.4, 'oak');
  box(doorPivot, 'Door inset panel', 0, -520, 200, 1, 475, 1450, 'interior');
  [-48, 5].forEach(hx => {
    box(doorPivot, 'Door handle plate', hx, -510, 870, 8, 28, 180, 'brass');
    box(doorPivot, 'Door lever handle', hx, -510, 965, 8, 105, 12, 'brass');
  });
  [180, 945, 1720].forEach(y => {
    cylinder(doorUnit, 'Door hinge', -3, 2124, y, 5, 65, 'brass');
  });
  doorPivot.rotation.y = Math.PI / 2;
  const doorButton = document.createElement('button');
  doorButton.id = 'door-toggle';
  doorButton.textContent = 'Close door';
  doorButton.style.cssText = 'width:100%;margin-bottom:10px';
  document.querySelector('.views').after(doorButton);
  let entranceOpen = true;
  const entranceAction = studio.registerAction(doorUnit, {
    id: 'entrance', label: 'Entrance door',
    getOpen: () => entranceOpen,
    setOpen: (open, immediate = false) => {
      entranceOpen = open;
      studio.moveTo(doorPivot.rotation, 'y', open ? Math.PI / 2 : 0, immediate);
      doorButton.textContent = open ? 'Close door' : 'Open door';
      doorButton.setAttribute('aria-pressed', String(open));
      studio.metrics.doorState = open ? 'open inward 90 degrees' : 'closed';
    }
  });
  doorButton.onclick = entranceAction.toggle;
  studio.entranceDoor = { pivot: doorPivot, action: entranceAction };
  text('SLIDING WINDOW', -120, 1000, 1990, 540);
  text('INWARD DOOR / 575 CLEAR', doorOffsetX + 320, 2040, 1990, 650);
  window.buildAccessiblePocket(studio);
  window.buildLowerTriangularCabinets(studio);
  window.populateKitchenDisplays(studio);
  studio.metrics = {
    stage: '19 - black-framed glazed displays / hood-side cabinets / spice pull-out',
    counterHeightMm: 900,
    counterDepthMm: 620,
    sinkBaseWidthMm: 900,
    sinkDoorNominalWidthsMm: [sinkDoorWidth, sinkDoorWidth],
    sinkCornerStileMm: sinkCornerStile,
    windowRecessLengthMm: recessEnd - recessStart,
    sinkSlabLengthMm: slabLength,
    slabEndFittingGapMm: fittingGap,
    sinkBaseSideFillerMm: filler,
    sinkBodyDimensionsMm: fixture.dimensions,
    sinkCutoutMm: fixture.cutout,
    sinkDetailQualification: 'Photo-based approximation; manufacturer installation template required',
    entranceOpeningMm: 635,
    entrancePlaneXmm: entrancePlaneX,
    doorFrameFrontXmm: doorOffsetX - 40,
    doorClearBetweenJambsMm: 575,
    doorLeafWidthMm: 565,
    doorState: 'open inward 90 degrees',
    windowOpeningMm: [990.6, 889],
    windowOuterFaceXmm: -254,
    windowAlignment: 'Outer face aligned to the unchanged exterior wall edge',
    cookingCounterHeightMm: studio.cookingZone.height,
    cookingCounterDepthMm: studio.cookingZone.front - studio.cookingZone.back,
    cookingHobWidthMm: studio.cookingZone.hob.width,
    cookingHobProvisionalCutoutMm: [560, 480],
    cookingBaseWidthsMm: [450, 600, 150, 400],
    preparationCabinetShelfHeightsMm: studio.cookingZone.prepShelves.map(shelf => shelf.height),
    alcoveDisplayDepthMm: studio.alcoveDisplay.depth,
    alcoveDisplayWidthsMm: studio.alcoveDisplay.cabinets.map(cabinet => cabinet.width),
    alcoveDisplayHeightsMm: studio.alcoveDisplay.heights,
    alcoveMicrowaveInstalled: false,
    alcoveElectricalInstallationConfirmed: false,
    alcoveVegetableBasketCount: studio.alcoveDisplay.vegetableBasketCount,
    alcoveVegetableBasketEnvelopeMm: [370, 180, 180],
    alcoveVegetableBasketTravelMm: 180,
    alcoveVegetableDrawerFrontWidthMm: 410,
    alcoveVegetableDrawerFrontThicknessMm: 12,
    alcoveVegetableDrawerFrontRevealMm: 2,
    alcoveVegetableRunnerInstallationConfirmed: false,
    alcoveVegetableVentilationConfirmed: false,
    hoodSideWallCabinetWidthsMm: studio.upperCabinets.map(cabinet => cabinet.width),
    hoodSideWallCabinetHeightsMm: studio.upperCabinets.map(cabinet => cabinet.height),
    upperAppliancesInstalled: ['Aquaguard - upright sideways orientation'],
    waterPurifierEnclosureMm: [350, 720, 400],
    waterPurifierInstalledFootprintMm: studio.waterPurifierCabinet.installedFootprintMm,
    waterPurifierInstallationConfirmed: false,
    waterPurifierServiceConnectionsConfirmed: false,
    waterPurifierFeedTubeOutsideDiameterMm: studio.waterPurifierCabinet.services.tubeOutsideDiameterMm,
    waterPurifierRejectAirGapMm: studio.waterPurifierCabinet.services.airGapMm,
    hoodSideWallCabinetClearancesConfirmed: false,
    blindCornerBodyWidthMm: studio.cookingZone.blindCorner.bodyWidthMm,
    blindCornerFrontWidthMm: studio.cookingZone.blindCorner.frontWidthMm,
    blindCornerStorageType: studio.cookingZone.blindCorner.storageType,
    blindCornerShelfCount: studio.cookingZone.blindCorner.shelves.length,
    blindCornerShelfLoadRatingConfirmed: studio.cookingZone.blindCorner.shelfLoadRatingConfirmed,
    bottlePulloutWidthMm: studio.cookingZone.bottlePullout.nominalWidthMm,
    bottlePulloutExtensionMm: studio.cookingZone.bottlePullout.travel,
    bottlePulloutBasketCount: studio.cookingZone.bottlePullout.baskets.length,
    bottlePulloutOperation: 'Independent slim pull-out on the left of the fixed hob',
    hobDrawerNominalFrontHeightsMm: studio.cookingZone.hobDrawers.map(drawer => drawer.nominalHeight),
    hobDrawerExtensionMm: 400,
    provisionalHobDrawerGapMm: studio.cookingZone.hobDrawerGapMm,
    hobDrawerArrangementConfirmed: false,
    hoodClearanceAbovePanSupportsMm: studio.cookingZone.hoodClearanceMm,
    hoodModel: studio.cookingZone.hood.model,
    hoodMode: studio.cookingZone.hood.mode,
    hoodBodyDimensionsMm: studio.cookingZone.hood.dimensionsMm,
    hoodAdvertisedAirflowM3h: studio.cookingZone.hood.advertisedAirflowM3h,
    hoodCeilingHeadroomMm: studio.cookingZone.hood.ceilingHeadroomMm,
    gasSupplyConfirmed: false,
    gasVentilationConfirmed: false,
    hoodOutletConfirmed: false,
    hoodDuctDiameterMm: studio.hoodDuct.nominalDiameterMm,
    hoodDuctLengthMm: Math.round(studio.hoodDuct.lengthMm),
    hoodDuctCabinetOpeningMm: studio.hoodDuct.partitionOpeningMm,
    hoodDuctInstallationConfirmed: false,
    hoodDuctWindowAltered: false,
    accessCabinetWidthMm: 400,
    triangularCabinetWidthsMm: [300, 300, 400],
    triangularCabinetDepthMm: 850,
    triangularDoorGlazingMm: 6,
    triangularShelfCounts: [1, 2, 0],
    blindPocketDepthMm: 800,
    rearStorageDepthAddedMm: 250,
    accessCabinetShiftMm: 5,
    accessCabinetClearOpeningMm: 364,
    blindPocketAccess: 'One internal hinged side door; no shelves, baskets or internal dividers',
    internalPocketDoorOpen: false,
    cabinetRoofClearanceMm: 15,
    cabinetVisibleScribeJointMm: 0.5,
    cabinetDoorsOpen: studio.cabinetsOpen,
    cabinetLedStrips: studio.cabinetLighting.length,
    cabinetLightingSpecification: 'Warm 3000K diffusers flush in routed 6 mm timber channels, including shelf undersides and each hob drawer; glass displays stay lit when shut, opaque bases and drawers use opening sensors; moisture protection needed by sink',
    plumbingConfirmed: false,
    windowOperationConfirmed: false
  };
  document.getElementById('subtitle').textContent = 'Glen 6001 SS TS / ducted / 600 x 500 x 140 mm / 1000 m3/h advertised. Revised bridge and 150 mm cabinet duct; supplier approval still required. Window and walls unchanged.';
  document.getElementById('aisle').textContent = '1534 mm to back-wall opening';
  document.getElementById('notes').textContent = 'Left of the fixed hob: the 400 mm hinged cabinet now has two 18 mm horizontal shelves, creating three storage levels. Each level has recessed warm lighting controlled by the cabinet door. The adjacent 150 mm bottle pull-out and 22.8 mm wall-fitting scribe are unchanged. On the right, a 450 mm hinged door opens a simple 900 mm blind-corner body: its floor and reinforced fixed shelf continue into the hidden space, without sliding hardware or an internal dividing wall. Recessed lights illuminate both levels and the blind side. The preview coordinates the corner and nearby sink doors; hob drawers can open independently. Deep storage is reach-in, best for infrequently used items; confirm reach, shelf support and load rating with the carpenter. Sink, hob/hood positions, walls and 900 mm joined counter are unchanged. Hob installation still requires supplier approval.';
  document.getElementById('notes').textContent += ' The shallow side niche has two 450 mm glazed displays, 250 mm deep, stepping from 2000 to 1700 mm to clear the original overhead structure. Each retains its full-height black-framed glass door and now has three vegetable drawers below the 850 mm divider, with illuminated crockery storage above. The 370 x 180 x 180 mm drawer bodies have solid stainless sides and backs, ventilated bases and full-width 410 mm rectangular oak fronts with inset open mesh, not all-wire baskets. Equal-height fronts fill the lower opening with only 2 mm sliding reveals around and between them. Through-cut finger grips avoid projecting handles behind the glass. The provisional front thickness is 12 mm to accommodate 200 mm runners within the shallow enclosure; confirm front construction and hardware before manufacture. Detailed textured onions, sweet potatoes and ginger are illustrative contents. Runners have 180 mm outward travel. The glass opens fully before a drawer extends; drawers retract before the glass closes. Keep door perimeter air gaps unobstructed; confirm passive airflow behind glass, produce suitability, cleanability, removable drawer boxes, runner availability and load rating. The provisional spare power point has moved above the drawer section and needs electrician approval. A convection microwave remains omitted because the 254 mm recess is too shallow. The triangular shelves still display crockery; the hidden-access cabinet stays clear. Continuous 150 mm skirting is retained.';
  document.getElementById('notes').textContent += ' The four opaque 300 mm-high upper cabinets retain mirrored 250 + 300 / 300 + 250 mm pairs, level handles and 2000 mm tops. The 350 mm-wide Aquaguard enclosure is now 720 mm high: its underside and upright sideways purifier are 120 mm lower, leaving space for the 150 mm round chimney duct. Drinking-water access remains through the 110 x 160 mm rectangular underside opening, with room for a 70 mm-wide, 90 mm-high cup. The lower opaque door hinges away from the pipe; a separate two-piece removable upper cover gives access to the full purifier and duct. A lit divider separates the appliance from the duct, retaining a dry cable gap. Confirm appliance removal, filter access, thermal separation, electrical protection and full-water structural loading with the suppliers. The geyser remains removed.';
  document.getElementById('notes').textContent += ' The selected Glen 6001 SS TS (CH6001SS60TSBFLTW) is shown in ducted mode at its published 600 W x 500 D x 140 H mm body dimensions, not the previous 70 mm placeholder. Its underside remains 750 mm above the 940 mm pan supports; the body top is 1830 mm, leaving 202 mm to the ceiling. Advertised airflow is 1000 m3/h, not guaranteed installed airflow. The matching bridge is shortened to 170 mm while keeping the 2000 mm front line. A genuine roof clearance pocket accommodates a provisional compact 80 mm centreline-radius bend; a gently falling full-bore 150 mm run enters individually aligned 160 mm cabinet holes. Product detailing, outlet location/diameter, compact elbow availability and all heat/installation clearances still need Glen confirmation. The multi-bend route may exceed the manufacturer bend limits; it is a spatial proposal, not an approved extraction installation. The pipe stops before the unchanged glazing. The orange circle marks a proposed outlet only: sliding sashes, structural opening and all original walls remain unchanged. A fixed window outlet panel, weather terminal, non-return provision, approved duct and cleaning access require supplier/window-installer design. Do not purchase or fabricate from this planning model alone. Use Chimney / duct route to inspect the connections and roof pocket.';
  document.getElementById('notes').textContent += ' Aquaguard services are now shown: an accessible cold-water isolation valve and blue inlet tube inside the enclosure, plus a high-level switched socket, inserted plug and black power lead above the wet connections. A separate small ivory reject-water tube exits through a grommet in the underside and follows the wall and window recess to a supported open outlet over the sink. Its end is 50 mm above the sink flood rim, not submerged or sealed into a drain; it is not the drinking-water line. The 6.4 mm tube diameter and appliance port positions are provisional. Confirm that the actual unit has an RO reject outlet, then have the manufacturer, plumber and electrician verify water pressure, tube type, discharge method, supports, electrical protection, local rules and water/electrical separation before installation.';
  studio.setStatus('Glen 6001 SS TS shown ducted at published body size; compact elbow and installation remain provisional. Evening lighting is default. Chimney / duct route opens the covers; window outlet is proposed only.');
};
