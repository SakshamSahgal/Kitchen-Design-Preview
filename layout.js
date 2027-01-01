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
  const windowHead = box(windowUnit, 'Window frame - head track', -203.2, 538, 1900.4, 40, 930.6, 30, 'windowFrame');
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
  studio.slidingWindow = { head: windowHead, sashes, action: windowAction };
  window.buildWindowHeadLight(studio);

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
    cookingBaseWidthsMm: [450, 600, 400],
    preparationCabinetShelfHeightsMm: studio.cookingZone.prepShelves.map(shelf => shelf.height),
    shallowReturnCabinetMm: [300, 172.8, studio.cookingZone.shallowReturn.height],
    shallowReturnUsableDepthMm: studio.cookingZone.shallowReturn.usableDepth,
    leftReturnCabinetMm: [studio.alcoveLeftReturn.width, studio.alcoveLeftReturn.depth, studio.alcoveLeftReturn.height],
    leftReturnRaisedWallClearanceMm: studio.alcoveLeftReturn.raisedWallClearanceMm,
    alcoveDisplayDepthMm: studio.alcoveDisplay.depth,
    alcoveDisplayWidthsMm: studio.alcoveDisplay.cabinets.map(cabinet => cabinet.width),
    alcoveDisplayFittedWidthsMm: studio.alcoveDisplay.cabinets.map(cabinet => cabinet.fittedWidth),
    alcoveDisplayUsableWidthsMm: studio.alcoveDisplay.cabinets.map(cabinet => cabinet.interiorWidth),
    alcoveDisplayHeightsMm: studio.alcoveDisplay.heights,
    alcoveMicrowaveInstalled: false,
    freestandingMicrowaveInstalled: true,
    alcoveElectricalInstallationConfirmed: false,
    alcoveVegetableBasketCount: studio.alcoveDisplay.vegetableBasketCount,
    alcoveVegetableBasketEnvelopesMm: studio.alcoveDisplay.cabinets.flatMap(c => c.baskets.map(b => [b.width, b.depth, b.height])),
    alcoveVegetableBasketTravelMm: studio.alcoveDisplay.cabinets[0].baskets[0].travel,
    alcoveVegetableDrawerFrontWidthsMm: studio.alcoveDisplay.cabinets.flatMap(c => c.baskets.map(b => b.frontWidth)),
    alcoveVegetableDrawerFrontThicknessMm: 12,
    alcoveVegetableDrawerFrontRevealMm: studio.alcoveDisplay.cabinets[0].baskets[0].frontSideGapMm,
    alcoveVegetableRunnerInstallationConfirmed: false,
    alcoveVegetableVentilationConfirmed: false,
    hoodSideWallCabinetWidthsMm: studio.upperCabinets.map(cabinet => cabinet.width),
    hoodSideWallCabinetHeightsMm: studio.upperCabinets.map(cabinet => cabinet.height),
    upperAppliancesInstalled: ['Aquaguard - upright sideways orientation'],
    microwaveModel: studio.microwave.model,
    microwaveCapacityLitres: studio.microwave.capacityLitres,
    microwavePlatformMm: null,
    microwaveSupportSurfaceMm: [studio.microwave.width, studio.microwave.depth, studio.microwave.shelfTop],
    microwavePlatformProjectionMm: studio.microwave.platformProjectionMm,
    microwaveApplianceProjectionMm: studio.microwave.applianceProjectionMm,
    microwaveCasingProjectionMm: studio.microwave.casingProjectionMm,
    microwaveManualClearancesMm: studio.microwave.manualClearancesMm,
    microwaveManufacturerManualVerified: studio.microwave.manufacturerManualVerified,
    microwavePlanningClearancesMm: studio.microwave.planningClearancesMm,
    microwaveApplianceDimensionsMm: studio.microwave.applianceDimensionsMm,
    microwaveTopGapMm: studio.microwave.topGapMm,
    microwaveRearGapMm: studio.microwave.rearGapMm,
    microwaveOakBackingThicknessMm: studio.microwave.backingThicknessMm,
    microwaveRearPlanningShortfallMm: studio.microwave.rearPlanningShortfallMm,
    microwaveSidePlanningShortfallMm: studio.microwave.sidePlanningShortfallMm,
    microwaveSocketLocation: studio.microwave.socketLocation,
    microwaveVentilationPlanningDeferred: studio.microwave.ventilationPlanningDeferred,
    microwaveRearWallGapMm: studio.microwave.rearWallGapMm,
    microwaveSideGapMm: studio.microwave.sideGapMm,
    microwaveOpenSideClearanceMm: studio.microwave.openSideClearanceMm,
    microwaveNearSideGapMm: studio.microwave.nearSideGapMm,
    microwaveOpenSideAvailable: studio.microwave.openSideAvailable,
    microwaveUpperStorageGapMm: studio.microwave.upperStorageGapMm,
    microwaveAbovePlanningShortfallMm: studio.microwave.abovePlanningShortfallMm,
    microwaveOpenShelfStorageClearHeightMm: studio.microwave.openShelfStorageClearHeightMm,
    microwaveUpperCupboardHeightMm: studio.microwave.upperCupboardHeightMm,
    clearAisleAtGlazedFrontsMm: studio.alcoveDisplay.frontX - 426.8,
    clearAisleOppositeSinkMm: studio.microwave.clearAisleMm,
    microwaveInstallationConfirmed: false,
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
    bottlePulloutRemoved: true,
    preparationBaseLeftMm: studio.cookingZone.preparationBaseLeftMm,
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
    hoodDuctWallPenetrationProposed: studio.hoodDuct.wallPenetrationProposed,
    hoodDuctWallOpeningMm: studio.hoodDuct.proposedWallOpening.toArray(),
    hoodDuctWallAltered: false,
    hoodDuctExteriorProjectionMm: studio.hoodDuct.exteriorOutlet.projectionMm,
    hoodDuctProposedExteriorEndMm: studio.hoodDuct.exteriorOutlet.end.toArray(),
    hoodDuctProposedFullLengthMm: Math.round(studio.hoodDuct.proposedFullLengthMm),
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
    cabinetLightingSpecification: 'Warm 3000K diffusers in routed 6 mm cabinet channels; the separately dimmable window-head light uses a surface-mounted shielded profile without routing the structure. Glass displays stay lit when shut; opaque bases and drawers use opening sensors. All follow the lighting master.',
    windowHeadLightLengthMm: studio.windowHeadLight.lengthMm,
    windowHeadLightColorTemperatureK: studio.windowHeadLight.colorTemperatureK,
    windowHeadLightLevelPercent: Math.round(studio.windowHeadLight.level * 100),
    windowHeadLightInstallationConfirmed: false,
    plumbingConfirmed: false,
    windowOperationConfirmed: false
  };
  document.getElementById('subtitle').textContent = 'Both equal glass cupboards above the microwave now lift upward from top hinges, with horizontal bottom pulls. The two 2000 mm-high glass cabinets beside them have matching shelf levels and six equal 287.3 mm-clear compartments. Left extension remains fitted to the raised wall and beam, without wall penetration. Microwave ventilation and installation approval remain deferred.';
  document.getElementById('aisle').textContent = '1436 mm at microwave handle / 1478 mm at cupboards';
  document.getElementById('notes').textContent = 'The 150 mm bottle-and-jar pull-out is removed. The whole 400 mm preparation base, including its two illuminated shelves, shifts 150 mm towards the fixed hob. Its door now hinges at the hob side with a proposed 86-degree restrictor to clear both the deeper alcove and neighboring hob drawers. The retained counter landing has a matching 172.8 mm fixed end closure. The original wall pier between the cooking run and alcove is unchanged, so this is not a continuous internal cabinet through that wall. The 900 mm blind-corner storage, coordinated sink doors, independent hob drawers and joined 900 mm-high worktop remain. Confirm hinges, restrictor hardware, supports, loads and reach before manufacture.';
  document.getElementById('notes').textContent += ' The fitted storage remains one continuous floor-to-top unit, with standard 600 + 300 mm storage widths, 427.8 mm depth and closed fronts at X1905. Full-height end panels, fitted returns and upper storage follow the unchanged stepped overheads at 1723.2 and 2000 mm. The extra space beside the cooking slab remains a matching 300 mm-wide, 2000 mm-high oak carcass with one tall black-framed clear glass door, five shelves and approximately 134.8 mm usable depth in front of the unchanged wall pier. There is no slab extension. The added 30 mm microwave board and its projecting lip are completely removed. The microwave sits directly on the existing 870 mm-high cabinet top, moved 4 mm inward toward the wall. All four illustrative feet are supported within the existing top panel, widened to 607.3 W x 405.8 D mm. The main casing extends 0.2 mm past the cabinet front; the door/handle reach 42.2 mm past it overall. No timber shelf or ledge bulges into the aisle. Nominal aisle is 1436 mm at the appliance handle and 1478 mm at the closed cabinets. The added lower shelf at 626 mm creates two 208 mm-clear compartments. Six recessed 3000K strips illuminate the shallow glass cabinet and follow the master switch. The microwave socket is 140 mm farther inward within the wall-backed recess. The support top and upper shelf now reach the backing without exposed-wall strips. A new illuminated open shelf at 1300 mm provides 182 mm clear storage above and 150 mm above the microwave, 150 mm short of the provisional overhead reservation; installation remains unapproved. Matching 6 mm oak-faced backing covers the wall from the lower storage at 870 mm to the uppers at 1500 mm, behind the microwave; the adjacent 300 mm bay now has a continuous full-height back and sides. The old rear socket opening is closed with continuous oak. The switched socket and plug are now mounted on the oak side panel at microwave height, with a real 68 x 78 mm side-panel cutout and the cord routed around the appliance. Both former double-panel filler voids are now part of the cabinets: one 18 mm outer side at each end, with floors, shelves, backs and roofs widened to meet it. Usable shelf widths grow from 564 to 607.3 mm and from 264 to 307.3 mm; fitted outer widths are 643.3 and 343.3 mm, while the nominal modules remain 600 + 300 mm and the remaining wide basket is now fitted to the enlarged opening. There are no open filler channels or redundant outer panels. The microwave is recentered on its widened top, leaving 67.65 mm to the far side and 85.65 mm to the near-side partition. The side socket and its real cutout move with the single finished outer side. One uninterrupted black-framed glass door runs from 152 to 1998 mm on the narrow cabinet, replacing its two separate doors and removing the horizontal front joint. The continuous sides and back remain; the internal shelves do not split the door. Five evenly spaced illuminated shelves divide the tall narrow cabinet into six compartments, each approximately 287.3 mm clear between the 18 mm boards. Its bottom vegetable basket, produce, runners, fittings and drawer action are removed. Only the wide basket below the microwave remains. Its wire body, base, back, rims, front frame, mesh and finger grip are widened together: the 597.3 mm wooden front now leaves 5 mm clearance on each side of the 607.3 mm opening. The basket body spans 563.3 mm; runners and their supports move outward symmetrically. Exact compatible basket availability or custom fabrication must be confirmed before manufacture. Its 300 mm runners/travel, twin wide-bay lower glass leaves and neighboring-door coordination remain. Ventilation planning remains deferred: the rear gap is 90 mm to the wood and 96 mm to the original wall, 10 mm below the provisional rear reservation; the 67.65 mm far-side gap is also 7.35 mm below the provisional side reservation. This is not installation approval. Confirm the exact manual, backing/enclosure suitability, actual feet and top-panel load rating, hinges, fixings and electrics before fabrication.';
  document.getElementById('notes').textContent += ' The four opaque 300 mm-high upper cabinets retain mirrored 250 + 300 / 300 + 250 mm pairs, level handles and 2000 mm tops. The 350 mm-wide Aquaguard enclosure is now 720 mm high: its underside and upright sideways purifier are 120 mm lower, leaving space for the 150 mm round chimney duct. Drinking-water access remains through the 110 x 160 mm rectangular underside opening, with room for a 70 mm-wide, 90 mm-high cup. One continuous 346 W x 716 H x 18 mm opaque oak door replaces the lower door and separate upper covers, with 2 mm perimeter reveals and no horizontal seam. It hinges at the wall side with a proposed 86-degree restrictor to keep the pull clear of the wall and avoid the adjacent upper door. Open this full-height door to access both the purifier and duct. A lit divider separates the appliance from the duct, retaining a dry cable gap. Confirm hinge/restrictor hardware, appliance removal, filter access, thermal separation, electrical protection and full-water structural loading with the suppliers. The geyser remains removed.';
  document.getElementById('notes').textContent += ' The selected Glen 6001 SS TS (CH6001SS60TSBFLTW) is shown in ducted mode at its published 600 W x 500 D x 140 H mm body dimensions. Its underside remains 750 mm above the 940 mm pan supports; the body top is 1830 mm, leaving 202 mm to the ceiling. Advertised airflow is 1000 m3/h, not guaranteed installed airflow. The 170 mm bridge retains the 2000 mm front line. Roof clearance pockets accommodate a provisional compact 80 mm centreline-radius hood bend; the gently falling full-bore 150 mm cabinet run then continues straight through both purifier cabinet sides to the side wall. All window-side bends, the exposed return and the window outlet marker are removed. Seven real 160 mm cabinet openings clear the pipe; the purifier front is now one full-height hinged door without a pipe notch. The proposed side-wall core centre is 1890 mm above the floor, 210 mm from the cooking wall. Solid pipe stops 5 mm before the original wall; the orange marker and inspection-only dashed guide show the proposed penetration through the wall, not an existing hole or functioning outlet. The original wall geometry, window and sliding sashes remain unchanged. Confirm that this wall can discharge outdoors legally and safely, and have the installer check structural members, concealed services, core/sleeve size, weather terminal, non-return provision, sealing, cleaning access and heat clearances. Exact hood outlet position/diameter and compact elbow availability still need Glen confirmation. Do not drill or fabricate from this planning model alone. Use Chimney / duct route to inspect the straight exit proposal.';
  document.getElementById('notes').textContent += ' Aquaguard services are now shown: an accessible cold-water isolation valve and blue inlet tube inside the enclosure, plus a high-level switched socket, inserted plug and black power lead above the wet connections. A separate small ivory reject-water tube exits through a grommet in the underside and follows the wall and window recess to a supported open outlet over the sink. Its end is 50 mm above the sink flood rim, not submerged or sealed into a drain; it is not the drinking-water line. The 6.4 mm tube diameter and appliance port positions are provisional. Confirm that the actual unit has an RO reject outlet, then have the manufacturer, plumber and electrician verify water pressure, tube type, discharge method, supports, electrical protection, local rules and water/electrical separation before installation.';
  document.getElementById('notes').textContent += ' The selected appliance is the black Panasonic NN-ST310QBFG, 25 L solo countertop microwave, replacing the larger Godrej rather than adding a second oven. Panasonic confirms 472 W x 378 D x 280 H mm, 11.4 kg and a 288 mm turntable. The black front, silver handle and touch-control layout follow the product reference; cavity, controls, vents and feet remain illustrative. Its forward-facing envelope is X1862.8-2240.8, D1370.75-1842.75 and Y870-1150. There are 90 mm to the oak backing, 96 mm to the original rear wall, 67.65 mm to the far cabinet side, 85.65 mm to the near-side cabinet partition and 150 mm to the new shelf; the original soffit is 577.2 mm above the appliance. These measured model gaps are NOT verified Panasonic installation requirements. Ventilation planning is deferred; the exact manual and installation approval remain outstanding. The front stays open but the near side is now enclosed, so the provisional one-open-side reservation is no longer met. Have Panasonic/the installer confirm required gaps, enclosure/backing suitability, vents, plug/cable space, actual foot support, panel loads, anchoring and electrical protection before fabrication. Manufacturer specifications: https://store.in.panasonic.com/microwave-ovens/25l-solo-microwave-oven-nn-st310qbfg-black-85-auto-cook-menus.html . Selected Amazon listing: https://www.amazon.in/dp/B0D7MFQLJR';
  document.getElementById('notes').textContent += ' The requested exterior exhaust end is now visible: a hollow 150 mm-diameter metal stub projects 100 mm beyond the exterior side-wall face, in direct line with the cabinet duct at 1890 mm centre height and 210 mm from the cooking wall. Exterior exhaust end opens a dedicated outside inspection view. This is the only proposed exterior addition. The portion concealed inside the wall is still shown dashed in the internal duct view; the original wall geometry is not cut, so this is not a functioning or approved penetration. Verify the true exterior face, wall/service/structural clearances, window and boundary discharge separation, weather terminal, backdraft protection and sealing before installation. The existing microwave and other appliance qualifications still apply.';
  document.getElementById('notes').textContent += ' The window-head light is a single approximately 931 mm-long 3000K opal line in a 38 x 24 mm black shielded aluminium profile, surface-mounted beneath the existing head. The room-side lip hides the source at normal standing eye level; light is aimed down and inward onto the sink rather than directly at the glazing. The profile stays 139 mm clear of the fixed window frame in the model and does not move with either sash. Window light controls its brightness independently from 0 to 100%; the lighting master also switches it off. Specify dimmable 24 V SELV, CRI 90+ and a sealed splash-resistant assembly with sealed ends. Driver location, wiring, fixing method, actual glare, light output and electrical protection remain unapproved; use a dry accessible driver location and have an electrician verify the installation. Do not cut or chase the structural head.';
  document.getElementById('notes').textContent += ' The far lower glass leaf and the nearby sloped access door retain coordinated opening. Both lower leaves open before the wide vegetable drawer extends; closing either retracts it first. The remaining 597.3 mm-wide vegetable front has equal 5 mm side gaps within the widened carcass and over 2 mm separation from the extended hob pan drawer, with 300 mm travel. Confirm hardware, tolerances and the door-use sequence on site.';
  studio.setStatus('Left extension fitted between the microwave cabinet and raised wall: 186.5 mm wide, 172.8 mm deep, 1545.4 mm high, plus oak head closure. Original architecture untouched. Two equal glass cupboards above microwave use divider at 1511.6 mm; 150 mm microwave gap retained.');
};
