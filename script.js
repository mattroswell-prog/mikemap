const mapCanvas = document.querySelector("#mapCanvas");
const mapStage = document.querySelector("#mapStage");
const propertyPanel = document.querySelector("#propertyPanel");
const propertyCard = propertyPanel.querySelector(".property-card");
const propertyClose = document.querySelector("#propertyClose");
const propertyStreet = document.querySelector("#propertyStreet");
const propertyLot = document.querySelector("#propertyLot");
const propertyPrice = document.querySelector("#propertyPrice");

const defaultViewBox = { x: 0, y: 0, width: 1792, height: 843 };
const minViewBoxWidth = 230;
const maxViewBoxWidth = 1792;

let svg;
let currentViewBox = { ...defaultViewBox };
let animationFrame = 0;
let activeLot = null;
let dragState = null;
let suppressNextClick = false;

const propertyDetails = [
  {
    street: "Waterford Farm Road",
    lot: "Lot 130 River Stone Halswell",
    price: "849k",
    description: "This stylish three bedroom home combines a practical floor plan with attention to detail to maximise functionality and lifestyle.",
  },
  {
    street: "Hiller Green Street",
    lot: "Lot 117 River Stone Halswell",
    price: "819k",
    description: "A bright, easy-care home with open living spaces, generous storage, and a quiet outlook over the neighbourhood lanes.",
  },
  {
    street: "Kauri Bend Drive",
    lot: "Lot 115 River Stone Halswell",
    price: "835k",
    description: "Designed for relaxed everyday living with a sunny kitchen, sheltered outdoor area, and practical bedroom separation.",
  },
  {
    street: "Willowbank Lane",
    lot: "Lot 113 River Stone Halswell",
    price: "875k",
    description: "A polished family plan with crisp modern finishes, an efficient footprint, and flexible space for guests or work.",
  },
  {
    street: "Riverstone Terrace",
    lot: "Lot 111 River Stone Halswell",
    price: "895k",
    description: "A low-maintenance home positioned for afternoon light, with open-plan living and a compact landscaped section.",
  },
  {
    street: "Copperleaf Road",
    lot: "Lot 119 River Stone Halswell",
    price: "809k",
    description: "Warm, simple, and functional, this plan pairs a private main suite with a connected kitchen, dining, and lounge.",
  },
  {
    street: "Meadowgate Avenue",
    lot: "Lot 121 River Stone Halswell",
    price: "849k",
    description: "A refined three bedroom layout with indoor-outdoor flow, smart storage, and durable finishes for everyday comfort.",
  },
  {
    street: "Stonebridge Crescent",
    lot: "Lot 123 River Stone Halswell",
    price: "829k",
    description: "A compact modern home with balanced room sizes, sunny living, and an easy connection to the garden edge.",
  },
  {
    street: "Lorenzo Lane",
    lot: "Lot 125 River Stone Halswell",
    price: "799k",
    description: "A tidy, efficient plan made for simple ownership, with open social spaces and a sheltered outdoor landing.",
  },
  {
    street: "Oakmere Street",
    lot: "Lot 109B River Stone Halswell",
    price: "865k",
    description: "An inviting home with a generous living zone, practical garaging, and quiet bedrooms tucked away from the street.",
  },
  {
    street: "Brookfield Way",
    lot: "Lot 109A River Stone Halswell",
    price: "855k",
    description: "Fresh contemporary styling meets a practical floor plan, giving the home an easy rhythm for busy households.",
  },
  {
    street: "Fernhill Drive",
    lot: "Lot 108 River Stone Halswell",
    price: "839k",
    description: "A sunny, low-fuss home with a strong kitchen hub, comfortable bedrooms, and simple outdoor maintenance.",
  },
  {
    street: "Tussock Rise",
    lot: "Lot 107 River Stone Halswell",
    price: "825k",
    description: "This home keeps daily life straightforward with connected living, thoughtful storage, and a calm private outlook.",
  },
  {
    street: "Silverstream Road",
    lot: "Lot 106 River Stone Halswell",
    price: "815k",
    description: "A smart turn-key option with a compact footprint, warm finishes, and everything arranged for easy routines.",
  },
  {
    street: "Cedar Row",
    lot: "Lot 105 River Stone Halswell",
    price: "805k",
    description: "A neatly resolved home offering comfortable living, sensible room placement, and a section designed for simplicity.",
  },
];

const soldStreetNames = [
  "Arden Lane",
  "Matai Grove",
  "Hazelwood Road",
  "Tara Street",
  "Longview Crescent",
  "Rimu Place",
  "Harakeke Drive",
  "Ashton Mews",
  "Kowhai Rise",
  "Linden Avenue",
  "Weka Terrace",
  "Bellbird Way",
];

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const setViewBox = (box) => {
  currentViewBox = box;
  svg.setAttribute(
    "viewBox",
    `${box.x} ${box.y} ${box.width} ${box.height}`
  );
};

const fitViewBox = (box) => {
  const aspect = defaultViewBox.width / defaultViewBox.height;
  const width = clamp(box.width, minViewBoxWidth, maxViewBoxWidth);
  const height = width / aspect;
  const x = clamp(box.x, defaultViewBox.x, defaultViewBox.width - width);
  const y = clamp(box.y, defaultViewBox.y, defaultViewBox.height - height);

  return { x, y, width, height };
};

const animateViewBox = (target, duration = 620) => {
  cancelAnimationFrame(animationFrame);

  const start = { ...currentViewBox };
  const startTime = performance.now();
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  const tick = (now) => {
    const progress = clamp((now - startTime) / duration, 0, 1);
    const eased = easeOut(progress);

    setViewBox({
      x: start.x + (target.x - start.x) * eased,
      y: start.y + (target.y - start.y) * eased,
      width: start.width + (target.width - start.width) * eased,
      height: start.height + (target.height - start.height) * eased,
    });

    if (progress < 1) {
      animationFrame = requestAnimationFrame(tick);
    }
  };

  animationFrame = requestAnimationFrame(tick);
};

const resetMap = () => {
  activeLot?.classList.remove("is-active");
  activeLot = null;
  propertyPanel.classList.remove("is-visible");
  animateViewBox(defaultViewBox);
};

const getAvailableDetails = (index) => propertyDetails[index % propertyDetails.length];

const getSoldDetails = (index) => ({
  street: soldStreetNames[index % soldStreetNames.length],
  lot: `Lot ${221 + index} River Stone Halswell`,
  price: "",
});

const renderPropertyDetails = (index, isSold) => {
  const details = isSold ? getSoldDetails(index) : getAvailableDetails(index);

  propertyStreet.textContent = details.street;
  propertyLot.textContent = details.lot;
  propertyPrice.textContent = details.price;
  propertyCard.classList.toggle("is-sold", isSold);
};

const zoomToLot = (lot) => {
  const bounds = lot.getBBox();
  const zoomWidth = Math.max(bounds.width * 8, 540);
  const target = fitViewBox({
    x: bounds.x + bounds.width / 2 - zoomWidth * 0.68,
    y: bounds.y + bounds.height / 2 - (zoomWidth / (defaultViewBox.width / defaultViewBox.height)) / 2,
    width: zoomWidth,
    height: zoomWidth / (defaultViewBox.width / defaultViewBox.height),
  });

  animateViewBox(target);
  propertyPanel.classList.add("is-visible");
};

const handleWheelZoom = (event) => {
  event.preventDefault();
  cancelAnimationFrame(animationFrame);

  const rect = svg.getBoundingClientRect();
  const pointerX = (event.clientX - rect.left) / rect.width;
  const pointerY = (event.clientY - rect.top) / rect.height;
  const svgX = currentViewBox.x + pointerX * currentViewBox.width;
  const svgY = currentViewBox.y + pointerY * currentViewBox.height;
  const factor = event.deltaY > 0 ? 1.14 : 0.88;
  const nextWidth = clamp(currentViewBox.width * factor, minViewBoxWidth, maxViewBoxWidth);
  const nextHeight = nextWidth / (defaultViewBox.width / defaultViewBox.height);

  setViewBox(
    fitViewBox({
      x: svgX - pointerX * nextWidth,
      y: svgY - pointerY * nextHeight,
      width: nextWidth,
      height: nextHeight,
    })
  );
};

const beginDrag = (event) => {
  if (event.button !== 0 || !svg) {
    return;
  }

  dragState = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    startBox: { ...currentViewBox },
    hasMoved: false,
  };
};

const updateDrag = (event) => {
  if (!dragState || event.pointerId !== dragState.pointerId) {
    return;
  }

  const dx = event.clientX - dragState.startX;
  const dy = event.clientY - dragState.startY;

  if (!dragState.hasMoved && Math.hypot(dx, dy) < 4) {
    return;
  }

  event.preventDefault();
  cancelAnimationFrame(animationFrame);
  dragState.hasMoved = true;
  suppressNextClick = true;
  mapStage.classList.add("is-dragging");

  if (!mapStage.hasPointerCapture(event.pointerId)) {
    mapStage.setPointerCapture(event.pointerId);
  }

  const rect = svg.getBoundingClientRect();
  const x = dragState.startBox.x - (dx / rect.width) * dragState.startBox.width;
  const y = dragState.startBox.y - (dy / rect.height) * dragState.startBox.height;

  setViewBox(fitViewBox({ ...dragState.startBox, x, y }));
};

const endDrag = (event) => {
  if (!dragState || event.pointerId !== dragState.pointerId) {
    return;
  }

  if (mapStage.hasPointerCapture(event.pointerId)) {
    mapStage.releasePointerCapture(event.pointerId);
  }

  mapStage.classList.remove("is-dragging");
  dragState = null;
};

const handleStageClick = (event) => {
  if (suppressNextClick) {
    suppressNextClick = false;
    event.preventDefault();
    event.stopPropagation();
    return;
  }

  const clickedLot = event.target.closest?.(".property-lot");

  if (!activeLot || clickedLot) {
    return;
  }

  resetMap();
  event.stopPropagation();
};

const makeLotsInteractive = () => {
  const availableLots = Array.from(
    svg.querySelectorAll('path[fill="#838C73"][stroke="#838C73"]')
  ).map((lot) => ({ lot, isSold: false }));

  const soldLots = Array.from(
    svg.querySelectorAll('path[fill="#B6AEA5"][stroke="#B6AEA5"]')
  ).map((lot) => ({ lot, isSold: true }));

  [...availableLots, ...soldLots].forEach(({ lot, isSold }, index) => {
    lot.classList.add("property-lot", isSold ? "is-sold" : "is-available");
    lot.setAttribute("tabindex", "0");
    lot.setAttribute("role", "button");
    lot.setAttribute(
      "aria-label",
      `${isSold ? "Sold property" : "Available property"} section ${index + 1}`
    );

    const activate = (event) => {
      if (suppressNextClick) {
        return;
      }

      event?.stopPropagation();

      if (activeLot === lot) {
        resetMap();
        return;
      }

      activeLot?.classList.remove("is-active");
      activeLot = lot;
      lot.classList.add("is-active");
      renderPropertyDetails(index, isSold);
      zoomToLot(lot);
    };

    lot.addEventListener("click", activate);
    lot.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });
  });
};

const loadSvgFromObject = () =>
  new Promise((resolve, reject) => {
    const object = document.createElement("object");

    object.type = "image/svg+xml";
    object.data = "assets/subdivision-block.svg";
    object.style.position = "absolute";
    object.style.width = "0";
    object.style.height = "0";
    object.style.opacity = "0";
    object.setAttribute("aria-hidden", "true");

    object.addEventListener("load", () => {
      const loadedSvg = object.contentDocument?.querySelector("svg");

      if (!loadedSvg) {
        object.remove();
        reject(new Error("SVG object loaded without an SVG document."));
        return;
      }

      const clonedSvg = loadedSvg.cloneNode(true);
      object.remove();
      resolve(clonedSvg);
    });

    object.addEventListener("error", () => {
      object.remove();
      reject(new Error("Unable to load subdivision SVG."));
    });

    document.body.appendChild(object);
  });

const loadMap = async () => {
  if (window.SUBDIVISION_SVG) {
    mapCanvas.innerHTML = window.SUBDIVISION_SVG;
    svg = mapCanvas.querySelector("svg");
  } else {
    try {
      const response = await fetch("assets/subdivision-block.svg");

      if (!response.ok) {
        throw new Error(`SVG request failed: ${response.status}`);
      }

      mapCanvas.innerHTML = await response.text();
      svg = mapCanvas.querySelector("svg");
    } catch (error) {
      svg = await loadSvgFromObject();
      mapCanvas.replaceChildren(svg);
    }
  }

  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  setViewBox(defaultViewBox);
  makeLotsInteractive();
  mapStage.addEventListener("click", handleStageClick, true);
  mapStage.addEventListener("wheel", handleWheelZoom, { passive: false });
  mapStage.addEventListener("pointerdown", beginDrag);
  mapStage.addEventListener("pointermove", updateDrag);
  mapStage.addEventListener("pointerup", endDrag);
  mapStage.addEventListener("pointercancel", endDrag);
  propertyClose.addEventListener("click", resetMap);
};

loadMap();
