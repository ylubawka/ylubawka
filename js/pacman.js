/* Оригинальная аркадная игра-лабиринт с головой из Minecraft-скина. */
(function () {
  'use strict';

  var best = 0;
  var columns = 21;
  var rows = 19;
  var audio = null;
  var directions = {
    ArrowLeft: { x: -1, y: 0, angle: Math.PI }, a: { x: -1, y: 0, angle: Math.PI },
    ArrowRight: { x: 1, y: 0, angle: 0 }, d: { x: 1, y: 0, angle: 0 },
    ArrowUp: { x: 0, y: -1, angle: -Math.PI / 2 }, w: { x: 0, y: -1, angle: -Math.PI / 2 },
    ArrowDown: { x: 0, y: 1, angle: Math.PI / 2 }, s: { x: 0, y: 1, angle: Math.PI / 2 }
  };
  var physicalKeys = { KeyA: 'a', KeyD: 'd', KeyW: 'w', KeyS: 's' };

  function open() {
    if (document.querySelector('.pacman-game')) return;

    var overlay = document.createElement('div');
    overlay.className = 'pacman-game';
    overlay.innerHTML = '<div class="pacman-box"><div class="pacman-top"><b class="mono pacman-score">0</b><span class="mono">рекорд <i class="pacman-best">' + best + '</i></span><span class="mono pacman-lives"></span><button type="button" class="pacman-x" aria-label="Закрыть">✕</button></div><canvas tabindex="0" aria-label="Лабиринт: собери огоньки и избегай монстров"></canvas><div class="maze-pad" role="group" aria-label="Управление направлением"><span></span><button type="button" data-dir="ArrowUp" aria-label="Вверх">▲</button><span></span><button type="button" data-dir="ArrowLeft" aria-label="Влево">◀</button><button type="button" data-dir="ArrowDown" aria-label="Вниз">▼</button><button type="button" data-dir="ArrowRight" aria-label="Вправо">▶</button></div><p class="pacman-hint mono">стрелки или WASD · тапни в сторону или нажми стрелку · собирай кристаллы и огоньки</p></div>';
    document.body.appendChild(overlay);

    var canvas = overlay.querySelector('canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = overlay.querySelector('.pacman-score');
    var bestEl = overlay.querySelector('.pacman-best');
    var livesEl = overlay.querySelector('.pacman-lives');
    var tile = Math.max(12, Math.floor(Math.min(22, (innerWidth - 32) / columns, (innerHeight - 150) / rows)));
    var width = columns * tile;
    var height = rows * tile;
    var dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (AudioContextType && !audio) audio = new AudioContextType();
    if (audio && audio.state === 'suspended') audio.resume();

    function playArcadeSound(notes) {
      if (!audio) return;
      var start = audio.currentTime;
      notes.forEach(function (frequency, index) {
        var oscillator = audio.createOscillator();
        var gain = audio.createGain();
        var at = start + index * .075;
        oscillator.type = index % 2 ? 'triangle' : 'square';
        oscillator.frequency.setValueAtTime(frequency, at);
        gain.gain.setValueAtTime(.0001, at);
        gain.gain.exponentialRampToValueAtTime(.024, at + .008);
        gain.gain.exponentialRampToValueAtTime(.0001, at + .065);
        oscillator.connect(gain);
        gain.connect(audio.destination);
        oscillator.start(at);
        oscillator.stop(at + .07);
      });
    }

    var maze, pellets, specials, player, ghosts, score, lives, playing, won, powerTime, chaseMode, pelletCount;
    var playerImage = new Image();
    playerImage.src = 'icons/skin.png';
    var playerDirection, nextDirection, playerClock, ghostClock, modeClock, raf = 0, previousTime = 0, animation = 0, swipeStart = null;

    function buildMaze() {
      maze = [];
      for (var y = 0; y < rows; y++) {
        maze[y] = [];
        for (var x = 0; x < columns; x++) {
          maze[y][x] = x === 0 || y === 0 || x === columns - 1 || y === rows - 1 ? '#' : '.';
        }
      }

      function horizontal(y, from, to, gap) {
        for (var x = from; x <= to; x++) if (x !== gap) maze[y][x] = '#';
      }
      function vertical(x, from, to, gap) {
        for (var y = from; y <= to; y++) if (y !== gap) maze[y][x] = '#';
      }

      horizontal(4, 2, 8, 5); horizontal(4, 12, 18, 15);
      horizontal(8, 2, 7, 4); horizontal(8, 13, 18, 16);
      horizontal(14, 2, 8, 5); horizontal(14, 12, 18, 15);
      vertical(5, 2, 7, 4); vertical(10, 2, 6, 4); vertical(15, 2, 7, 4);
      vertical(5, 10, 16, 12); vertical(10, 12, 16, 14); vertical(15, 10, 16, 12);

      pellets = maze.map(function (line) {
        return line.map(function (cell) { return cell === '.'; });
      });
      specials = maze.map(function (line) {
        return line.map(function () { return false; });
      });
      [[1, 1], [19, 1], [1, 17], [19, 17]].forEach(function (point) {
        pellets[point[1]][point[0]] = 2;
      });
      [[3, 1], [17, 1], [3, 17], [17, 17]].forEach(function (point) {
        specials[point[1]][point[0]] = true;
        pellets[point[1]][point[0]] = false;
      });
    }

    function reset() {
      buildMaze();
      score = 0;
      lives = 3;
      playing = true;
      won = false;
      powerTime = 0;
      chaseMode = true;
      modeClock = 0;
      pelletCount = 0;
      player = { x: 1, y: 1 };
      playerDirection = directions.ArrowRight;
      nextDirection = playerDirection;
      ghosts = [
        { x: 19, y: 1, color: '#ff735f', kind: 'hunter', startX: 19, startY: 1 },
        { x: 1, y: 17, color: '#a779ff', kind: 'scout', startX: 1, startY: 17 },
        { x: 19, y: 17, color: '#43d8c6', kind: 'patrol', startX: 19, startY: 17, waypoint: 0 },
        { x: 10, y: 9, color: '#f5a640', kind: 'sneak', startX: 10, startY: 9 }
      ];
      playerClock = 0;
      ghostClock = 0;
      scoreEl.textContent = '0';
      livesEl.textContent = '♥ ♥ ♥';
    }

    function canMove(actor, direction) {
      var x = actor.x + direction.x;
      var y = actor.y + direction.y;
      return x >= 0 && x < columns && y >= 0 && y < rows && maze[y][x] !== '#';
    }

    function eatPellet() {
      var pellet = pellets[player.y][player.x];
      if (specials[player.y][player.x]) {
        specials[player.y][player.x] = false;
        score += 100;
        playArcadeSound([523, 659, 784]);
      }
      if (pellet === true) {
        score += 10;
        pellets[player.y][player.x] = false;
        pelletCount++;
        if (pelletCount % 2 === 0) playArcadeSound([440 + (pelletCount % 4) * 55]);
      } else if (pellet === 2) {
        score += 50;
        pellets[player.y][player.x] = false;
        powerTime = 7;
        playArcadeSound([392, 494, 587, 740]);
      }
      if (score > best) {
        best = score;
        bestEl.textContent = best;
      }
      scoreEl.textContent = score;
      if (!pellets.some(function (line) { return line.some(function (pellet) { return pellet === true || pellet === 2; }); })
        && !specials.some(function (line) { return line.some(Boolean); })) {
        playing = false;
        won = true;
        playArcadeSound([523, 659, 784, 988]);
      }
    }

    function walkableTarget(x, y) {
      x = Math.max(1, Math.min(columns - 2, x));
      y = Math.max(1, Math.min(rows - 2, y));
      if (maze[y][x] !== '#') return { x: x, y: y };
      for (var radius = 1; radius < Math.max(columns, rows); radius++) {
        for (var dy = -radius; dy <= radius; dy++) {
          for (var dx = -radius; dx <= radius; dx++) {
            var nx = x + dx, ny = y + dy;
            if (nx > 0 && nx < columns - 1 && ny > 0 && ny < rows - 1 && maze[ny][nx] !== '#') return { x: nx, y: ny };
          }
        }
      }
      return { x: 1, y: 1 };
    }

    function distanceMap(target) {
      target = walkableTarget(target.x, target.y);
      var distances = maze.map(function (line) {
        return line.map(function () { return Infinity; });
      });
      var queue = [target];
      distances[target.y][target.x] = 0;
      for (var head = 0; head < queue.length; head++) {
        var cell = queue[head];
        [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }].forEach(function (direction) {
          var x = cell.x + direction.x, y = cell.y + direction.y;
          if (maze[y] && maze[y][x] !== '#' && distances[y][x] === Infinity) {
            distances[y][x] = distances[cell.y][cell.x] + 1;
            queue.push({ x: x, y: y });
          }
        });
      }
      return distances;
    }

    function ghostTarget(ghost) {
      var ahead = 3;
      if (!chaseMode) {
        if (ghost.kind === 'hunter') return { x: 19, y: 1 };
        if (ghost.kind === 'scout') return { x: 1, y: 1 };
        if (ghost.kind === 'patrol') return { x: 19, y: 17 };
        return { x: 1, y: 17 };
      }
      if (ghost.kind === 'hunter') return { x: player.x, y: player.y };
      if (ghost.kind === 'scout') return { x: player.x + playerDirection.x * ahead, y: player.y + playerDirection.y * ahead };
      if (ghost.kind === 'patrol') {
        var route = [{ x: 19, y: 1 }, { x: 19, y: 17 }, { x: 1, y: 17 }, { x: 1, y: 1 }];
        var target = route[ghost.waypoint];
        if (ghost.x === target.x && ghost.y === target.y) ghost.waypoint = (ghost.waypoint + 1) % route.length;
        return route[ghost.waypoint];
      }
      var distance = Math.abs(ghost.x - player.x) + Math.abs(ghost.y - player.y);
      return distance > 5 ? { x: player.x, y: player.y } : { x: 19 - player.x, y: 17 - player.y };
    }

    function moveGhost(ghost) {
      var target = ghostTarget(ghost);
      var distances = distanceMap(powerTime > 0 ? player : target);
      var options = [
        { x: 1, y: 0 }, { x: -1, y: 0 },
        { x: 0, y: 1 }, { x: 0, y: -1 }
      ].filter(function (direction) { return canMove(ghost, direction); });
      if (options.length > 1) {
        options = options.filter(function (direction) {
          return direction.x !== -ghost.dirX || direction.y !== -ghost.dirY;
        });
      }
      if (!options.length) return;
      options.sort(function (a, b) {
        var da = distances[ghost.y + a.y][ghost.x + a.x];
        var db = distances[ghost.y + b.y][ghost.x + b.x];
        return powerTime > 0 ? db - da : da - db;
      });
      var direction = options[0];
      ghost.x += direction.x;
      ghost.y += direction.y;
      ghost.dirX = direction.x;
      ghost.dirY = direction.y;
    }

    function checkCollisions() {
      ghosts.forEach(function (ghost) {
        if (ghost.x !== player.x || ghost.y !== player.y) return;
        if (powerTime > 0) {
          score += 200;
          playArcadeSound([784, 659, 988]);
          ghost.x = ghost.startX;
          ghost.y = ghost.startY;
        } else {
          lives--;
          playArcadeSound([330, 247, 185]);
          livesEl.textContent = new Array(Math.max(0, lives) + 1).join('♥ ');
          if (lives <= 0) {
            playing = false;
            playArcadeSound([294, 220, 165]);
            return;
          }
          player = { x: 1, y: 1 };
          playerDirection = directions.ArrowRight;
          nextDirection = playerDirection;
          ghosts.forEach(function (enemy) {
            enemy.x = enemy.startX;
            enemy.y = enemy.startY;
          });
          powerTime = 0;
        }
      });
      scoreEl.textContent = score;
      if (score > best) {
        best = score;
        bestEl.textContent = best;
      }
    }

    function update(delta) {
      powerTime = Math.max(0, powerTime - delta);
      playerClock += delta;
      ghostClock += delta;
      modeClock += delta;
      animation += delta * 12;
      if (modeClock >= 8) {
        chaseMode = !chaseMode;
        modeClock = 0;
      }

      if (playerClock > .12) {
        playerClock = 0;
        if (canMove(player, nextDirection)) playerDirection = nextDirection;
        if (canMove(player, playerDirection)) {
          player.x += playerDirection.x;
          player.y += playerDirection.y;
        }
        eatPellet();
        checkCollisions();
      }
      if (ghostClock > .2 && playing) {
        ghostClock = 0;
        ghosts.forEach(moveGhost);
        checkCollisions();
      }
    }

    function draw() {
      ctx.fillStyle = '#080d20';
      ctx.fillRect(0, 0, width, height);
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < columns; x++) {
          var left = x * tile;
          var top = y * tile;
          if (maze[y][x] === '#') {
            ctx.fillStyle = '#122551';
            ctx.fillRect(left + 1, top + 1, tile - 2, tile - 2);
            ctx.strokeStyle = '#2856a5';
            ctx.lineWidth = Math.max(1, tile * .07);
            ctx.strokeRect(left + 2, top + 2, tile - 4, tile - 4);
          } else if (specials[y][x]) {
            var gemX = left + tile / 2, gemY = top + tile / 2, gem = tile * .2;
            ctx.fillStyle = '#65e6ed';
            ctx.beginPath();
            ctx.moveTo(gemX, gemY - gem);
            ctx.lineTo(gemX + gem, gemY);
            ctx.lineTo(gemX, gemY + gem);
            ctx.lineTo(gemX - gem, gemY);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#d1ffff';
            ctx.lineWidth = 1;
            ctx.stroke();
          } else if (pellets[y][x]) {
            ctx.fillStyle = '#ffe5a0';
            var radius = pellets[y][x] === 2 ? tile * (.22 + Math.sin(animation) * .035) : tile * .09;
            ctx.beginPath();
            ctx.arc(left + tile / 2, top + tile / 2, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      var px = (player.x + .5) * tile;
      var py = (player.y + .5) * tile;
      var headSize = tile * .72;
      var headDepth = tile * .13;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(playerDirection.angle);
      ctx.fillStyle = '#171a20';
      ctx.beginPath();
      ctx.moveTo(-headSize / 2, -headSize / 2);
      ctx.lineTo(headSize / 2, -headSize / 2);
      ctx.lineTo(headSize / 2 + headDepth, -headSize / 2 - headDepth);
      ctx.lineTo(-headSize / 2 + headDepth, -headSize / 2 - headDepth);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#795c3e';
      ctx.beginPath();
      ctx.moveTo(headSize / 2, -headSize / 2);
      ctx.lineTo(headSize / 2 + headDepth, -headSize / 2 - headDepth);
      ctx.lineTo(headSize / 2 + headDepth, headSize / 2 - headDepth);
      ctx.lineTo(headSize / 2, headSize / 2);
      ctx.closePath();
      ctx.fill();
      if (playerImage.complete && playerImage.naturalWidth) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(playerImage, 8, 8, 8, 8, -headSize / 2, -headSize / 2, headSize, headSize);
        ctx.drawImage(playerImage, 40, 8, 8, 8, -headSize / 2, -headSize / 2, headSize, headSize);
      } else {
        ctx.fillStyle = '#c39162';
        ctx.fillRect(-headSize / 2, -headSize / 2, headSize, headSize);
      }
      ctx.restore();

      ghosts.forEach(function (ghost) {
        var gx = (ghost.x + .5) * tile;
        var gy = (ghost.y + .5) * tile;
        var size = tile * .62;
        ctx.fillStyle = powerTime > 0 ? '#4775d7' : ghost.color;
        if (ghost.kind === 'hunter') {
          ctx.fillRect(gx - size * .42, gy - size * .38, size * .84, size * .8);
          ctx.fillRect(gx - size * .09, gy - size * .7, size * .18, size * .34);
        } else if (ghost.kind === 'scout') {
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-size * .4, -size * .4, size * .8, size * .8);
          ctx.restore();
          ctx.fillRect(gx - size * .45, gy - size * .47, size * .18, size * .2);
          ctx.fillRect(gx + size * .27, gy - size * .47, size * .18, size * .2);
        } else if (ghost.kind === 'patrol') {
          ctx.beginPath();
          ctx.moveTo(gx, gy - size * .62);
          ctx.lineTo(gx + size * .55, gy - size * .25);
          ctx.lineTo(gx + size * .46, gy + size * .42);
          ctx.lineTo(gx, gy + size * .62);
          ctx.lineTo(gx - size * .46, gy + size * .42);
          ctx.lineTo(gx - size * .55, gy - size * .25);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(gx - size * .5, gy - size * .28, size, size * .65);
          ctx.fillRect(gx - size * .43, gy - size * .48, size * .22, size * .28);
          ctx.fillRect(gx + size * .21, gy - size * .48, size * .22, size * .28);
          ctx.fillRect(gx - size * .66, gy + size * .12, size * .2, size * .19);
          ctx.fillRect(gx + size * .46, gy + size * .12, size * .2, size * .19);
        }
        ctx.fillStyle = '#17202a';
        ctx.fillRect(gx - size * .24, gy - size * .12, size * .13, size * .18);
        ctx.fillRect(gx + size * .11, gy - size * .12, size * .13, size * .18);
        ctx.fillStyle = 'rgba(255,255,255,.28)';
        ctx.fillRect(gx - size * .4, gy + size * .23, size * .8, size * .08);
      });

      if (!playing) {
        ctx.fillStyle = 'rgba(3,6,18,.78)';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = won ? '#ffe16b' : '#fff';
        ctx.font = '800 ' + Math.max(18, tile) + 'px system-ui,sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(won ? 'Лабиринт пройден!' : 'Игра окончена', width / 2, height / 2 - 8);
        ctx.fillStyle = '#ffd21c';
        ctx.font = '700 ' + Math.max(12, tile * .72) + 'px system-ui,sans-serif';
        ctx.fillText('счёт ' + score + ' · тап — заново', width / 2, height / 2 + tile);
      }
    }

    function frame(time) {
      var delta = previousTime ? Math.min(.04, (time - previousTime) / 1000) : .016;
      previousTime = time;
      if (playing) update(delta);
      draw();
      raf = requestAnimationFrame(frame);
    }

    function close() {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', onKeyDown);
      overlay.remove();
      if (audio) {
        audio.close();
        audio = null;
      }
    }

    function onKeyDown(event) {
      var direction = directions[event.key] || directions[event.code] || directions[physicalKeys[event.code]];
      if (direction) {
        nextDirection = direction;
        event.preventDefault();
      } else if (event.key === 'Escape') {
        close();
      }
    }

    function onPointerUp(event) {
      if (!swipeStart) return;
      var dx = event.clientX - swipeStart.x;
      var dy = event.clientY - swipeStart.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 18) {
        nextDirection = Math.abs(dx) > Math.abs(dy)
          ? (dx < 0 ? directions.ArrowLeft : directions.ArrowRight)
          : (dy < 0 ? directions.ArrowUp : directions.ArrowDown);
      } else {
        nextDirection = swipeStart.direction;
      }
      swipeStart = null;
    }

    canvas.addEventListener('pointerdown', function (event) {
      var rect = canvas.getBoundingClientRect();
      var tapX = (event.clientX - rect.left) / tile;
      var tapY = (event.clientY - rect.top) / tile;
      var dx = tapX - player.x - .5;
      var dy = tapY - player.y - .5;
      swipeStart = {
        x: event.clientX,
        y: event.clientY,
        direction: Math.abs(dx) > Math.abs(dy)
          ? (dx < 0 ? directions.ArrowLeft : directions.ArrowRight)
          : (dy < 0 ? directions.ArrowUp : directions.ArrowDown)
      };
      if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
      if (!playing) reset();
    });
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', function () { swipeStart = null; });
    overlay.querySelectorAll('.maze-pad button').forEach(function (button) {
      button.addEventListener('click', function () {
        if (!playing) reset();
        nextDirection = directions[button.getAttribute('data-dir')];
      });
    });
    addEventListener('keydown', onKeyDown);
    overlay.querySelector('.pacman-x').addEventListener('click', close);
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) close();
    });

    reset();
    canvas.focus();
    raf = requestAnimationFrame(frame);
  }

  window.ULPacman = { open: open };
})();
