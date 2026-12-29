"use strict";

const FantasyArt = (() => {
  const ink = "#171627";
  const soldierFrames = new Map();
  const images = new Map();
  const silhouettes = new Map();
  const buildings = { class: "fortified-keep", club: "barracks", fort: "royal-castle", tower: "archer-tower" };
  const spriteNames = {
    dragon: "dragon-flight",
    fire_dragon: "dragon-flight",
    ice_dragon: "ice-dragon-flight",
    storm_dragon: "storm-dragon-flight",
  };

  function assetPath(name) {
    return `assets/heraldry/${spriteNames[name] || name}.webp`;
  }

  function imageFor(name) {
    const key = spriteNames[name] || name;
    if (!images.has(key)) {
      const image = new Image();
      image.src = `assets/heraldry/${key}.webp`;
      images.set(key, image);
    }
    return images.get(key);
  }

  function preload() {
    for (const name of [...Object.values(buildings), ...Object.keys(FANTASY_TROOPS)]) imageFor(name);
  }

  function outlinedSprite(name, color, size, edge) {
    const spriteKey = spriteNames[name] || name;
    const key = `${spriteKey}/${color}`;
    if (silhouettes.has(key)) return silhouettes.get(key);
    const image = imageFor(spriteKey);
    if (!image.complete || !image.naturalWidth) return null;
    const canvas = document.createElement("canvas");
    const span = size - edge * 2;
    const scale = span / Math.max(image.naturalWidth, image.naturalHeight);
    const w = Math.round(image.naturalWidth * scale);
    const h = Math.round(image.naturalHeight * scale);
    canvas.width = w + edge * 2;
    canvas.height = h + edge * 2;
    const sprite = canvas.getContext("2d");
    sprite.imageSmoothingQuality = "high";
    for (const [x, y] of [[0, edge], [edge * 2, edge], [edge, 0], [edge, edge * 2], [0, 0], [edge * 2, 0], [0, edge * 2], [edge * 2, edge * 2]]) {
      sprite.drawImage(image, x, y, w, h);
    }
    sprite.globalCompositeOperation = "source-in";
    sprite.fillStyle = color;
    sprite.fillRect(0, 0, canvas.width, canvas.height);
    sprite.globalCompositeOperation = "source-over";
    sprite.drawImage(image, edge, edge, w, h);
    silhouettes.set(key, canvas);
    return canvas;
  }

  function drawBase(ctx, base, faction) {
    const color = base.hitFlash > 0.52 ? "#ff6770" : base.frozenTimer > 0 ? "#7ce8ff" : faction.color;
    const art = outlinedSprite(buildings[base.type], color, 156, 5);
    if (art) {
      const height = (base.type === "fort" ? 66 : 58) + (base.level - 1) * 3;
      const width = height * art.width / art.height;
      ctx.drawImage(art, -width / 2, 17 - height, width, height);
      if (base.frozenTimer > 0) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = "#7ce8ff";
        ctx.beginPath();
        ctx.arc(0, -10, base.radius + 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (base.level > 1) {
        ctx.fillStyle = "#ffcf76";
        ctx.fillRect(-7, 7, 5, 2);
        if (base.level === 3) ctx.fillRect(3, 7, 5, 2);
      }
      return;
    }
    const tower = base.type === "tower";
    const barracks = base.type === "club";
    const castle = base.type === "fort";
    const reinforced = base.level > 1;
    const crest = base.level === 3 ? "#f7cb75" : faction.light;
    ctx.save();
    ctx.translate(-24, -30);
    ctx.scale(2, 2);
    function pixel(c, x, y, width, height) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, width, height);
    }
    pixel("#141121b0", 1, 19, 22, 5);
    pixel("#252235", 2, 20, 20, 2);
    if (barracks) {
      pixel(ink, 2, 9, 20, 13);
      pixel("#6b5147", 4, 13, 16, 8);
      pixel("#bda185", 5, 14, 14, 6);
      for (let i = 0; i < 4; i++) {
        pixel(i % 2 === 0 ? faction.color : faction.dark, 2 + i * 2, 11 - i * 2, 20 - i * 4, 2);
      }
      pixel("#f7c875", 6, 16, 3, 2);
      pixel("#f7c875", 15, 16, 3, 2);
    } else {
      const left = tower ? 8 : castle ? 2 : 4;
      const width = 24 - left * 2;
      const top = tower ? 5 : castle ? 8 : 10;
      const stone = base.hitFlash > 0 ? "#e4d1b6" : reinforced ? "#8d92a9" : "#76798d";
      pixel(ink, left - 1, top, width + 2, 22 - top);
      pixel(stone, left, top + 2, width, 19 - top);
      pixel("#55566f", left + width - 3, top + 2, 3, 19 - top);
      for (let y = top + 5; y < 21; y += 3) pixel("#55566f", left, y, width, 1);
      for (let x = left; x < left + width; x += 4) pixel(stone, x, top, 2, 3);
      pixel(crest, left, top + 2, width, 1);
      if (castle) {
        for (const x of [2, 17]) {
          pixel(ink, x - 1, 4, 7, 17);
          pixel(stone, x, 6, 5, 14);
          pixel(stone, x, 4, 2, 2);
          pixel(stone, x + 3, 4, 2, 2);
          pixel(crest, x + 2, 9, 1, 3);
        }
      } else if (tower) {
        pixel(faction.dark, 6, 7, 12, 3);
        pixel(faction.color, 8, 5, 8, 2);
      }
    }
    pixel(ink, 9, 16, 6, 6);
    pixel("#a47d61", 10, 16, 4, 1);
    pixel("#4e3540", 10, 17, 4, 4);
    pixel(ink, 11, 1, 2, 11);
    pixel(crest, 12, 0, 1, 3);
    pixel(faction.color, 13, 2, 7, 3);
    pixel(faction.dark, 13, 5, 5, 2);
    ctx.restore();
  }

  function soldierFrame(faction, training, stride) {
    const key = `${faction.id}/${training}/${stride}`;
    if (soldierFrames.has(key)) return soldierFrames.get(key);
    const canvas = document.createElement("canvas");
    canvas.width = 13;
    canvas.height = 15;
    const sprite = canvas.getContext("2d");
    function pixel(c, x, y, w, h) {
      sprite.fillStyle = c;
      sprite.fillRect(x, y, w, h);
    }
    const metal = training === 3 ? "#f4cd7d" : training === 2 ? "#c8d6e5" : "#99a7ac";
    pixel(ink, 3, 2, 6, 6);
    pixel(ink, 2, 7, 8, 5);
    pixel(ink, 3, 11, 2, 3 - stride);
    pixel(ink, 7 + stride, 11, 2, 2 + stride);
    pixel(metal, 4, 2, 4, 3);
    pixel(metal, 3, 4, 6, 1);
    pixel("#ebac78", 5, 5, 3, 2);
    pixel(ink, 7, 5, 1, 1);
    pixel(faction.dark, 4, 7, 5, 4);
    pixel(metal, 6, 7, 3, 2);
    pixel(faction.light, 1, 7, 4, 4);
    pixel(faction.color, 2, 8, 3, 3);
    pixel(faction.dark, 2, 11, 2, 1);
    pixel("#ffdda2", 10, 3, 1, 6);
    pixel(metal, 9, 8, 3, 1);
    if (training > 1) pixel(faction.color, 4, 0, 3, 2);
    soldierFrames.set(key, canvas);
    return canvas;
  }

  function drawFormation(ctx, squad, faction, elapsed) {
    if (isDragonTroop(squad.troop)) return drawDragon(ctx, squad, faction, elapsed);
    const count = Math.ceil(squad.count);
    const visible = Math.min(18, count <= 6 ? count : 6 + Math.ceil((count - 6) / 3));
    const across = Math.min(visible, Math.ceil(Math.sqrt(visible * 1.4)));
    const rows = Math.ceil(visible / across);
    const direction = squad.heading;
    const large = count >= 24;
    const facing = direction.x < -0.15 ? -1 : 1;
    const outlineColor = squad.hitFlash > 0 ? "#ff6770" : squad.slowTimer > 0 ? "#7ce8ff" : faction.color;
    const troopArt = outlinedSprite(squad.troop, outlineColor, 70, 3);
    const troopHeight = squad.troop === "cavalry" ? 22 : 18;
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < visible; i++) {
      const row = Math.floor(i / across);
      const rowSize = Math.min(across, visible - row * across);
      const side = (i % across - (rowSize - 1) / 2) * 12;
      const depth = ((rows - 1) / 2 - row) * 14;
      const x = Math.round(direction.x * depth - direction.y * side);
      const y = Math.round(direction.y * depth + direction.x * side * 0.88);
      const stride = Math.floor(elapsed * 9 + i * 0.65) % 2;
      ctx.fillStyle = "#15122492";
      ctx.fillRect(x - 4, y + 5, 9, 2);
      ctx.save();
      ctx.translate(x, y - stride);
      ctx.scale(facing, 1);
      if (troopArt) {
        const width = troopHeight * troopArt.width / troopArt.height;
        ctx.drawImage(troopArt, -width / 2, 6 - troopHeight, width, troopHeight);
        if (squad.training > 1) {
          ctx.fillStyle = squad.training === 3 ? "#ffcc70" : "#ece4d0";
          ctx.fillRect(-2, 6, 4, 1);
        }
      } else {
        ctx.drawImage(soldierFrame(faction, squad.training, stride), -6, -8);
      }
      ctx.restore();
      if (large && i === 0) {
        const wave = Math.floor(elapsed * 7) % 2;
        ctx.fillStyle = "#ffdd9c";
        ctx.fillRect(x - 6, y - 20, 2, 17);
        ctx.fillStyle = faction.color;
        ctx.fillRect(x - 4, y - 19, 10, 5 + wave);
        ctx.fillStyle = faction.light;
        ctx.fillRect(x, y - 18, 2, 3);
      }
    }
    return large ? 24 : rows > 1 ? 19 : 15;
  }

  function drawDragon(ctx, squad, faction, elapsed) {
    const troopKey = squad.troop === "dragon" ? "fire_dragon" : squad.troop;
    const troopInfo = FANTASY_TROOPS[troopKey] || FANTASY_TROOPS.fire_dragon;
    const outlineColor = squad.hitFlash > 0 ? "#ff686e" : faction.color;
    const art = outlinedSprite(troopKey, outlineColor, 192, 5) || outlinedSprite("fire_dragon", outlineColor, 192, 5);
    const bob = Math.sin(elapsed * 12) * 3;

    // Elemental aura glow behind dragon
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.1 * Math.sin(elapsed * 9);
    ctx.fillStyle = troopInfo.color;
    ctx.beginPath();
    ctx.ellipse(0, -10 + bob, 32, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#0c0b2488";
    ctx.beginPath();
    ctx.ellipse(0, 10, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -13 + bob);
    ctx.scale(squad.heading.x < -0.1 ? -1 : 1, 1);
    if (art) {
      const width = 72;
      const height = width * art.height / art.width;
      ctx.drawImage(art, -width / 2, -height / 2, width, height);
    } else {
      ctx.drawImage(soldierFrame(faction, 3, 0), -10, -14, 20, 26);
    }
    ctx.restore();

    ctx.fillStyle = "#191221";
    ctx.fillRect(-19, 17, 38, 5);
    ctx.fillStyle = troopInfo.color;
    ctx.fillRect(-18, 18, 36 * Math.max(0, squad.count / DRAGON_SORTIE.health), 3);
    return 38;
  }

  return { drawBase, drawFormation, preload, assetPath, buildingPath: (type) => assetPath(buildings[type]) };
})();
