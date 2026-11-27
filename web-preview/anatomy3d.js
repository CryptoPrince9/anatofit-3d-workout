/**
 * AnatoFit Zero-Dependency 60 FPS 3D Anatomical Muscle Renderer (Mobile Touch + Offline Ready)
 * Projects articulated 3D ellipsoid muscle groups & skeletal segments with Lambertian + Emissive
 * glow shading, highlighting Primary Muscles (#FF2A3C Crimson) & Secondary Stabilizers (#FF8C1A Orange).
 */
(function (global) {
  function rotX(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
  }
  function rotY(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  }
  function rotZ(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
  }
  function add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }

  class Anatomy3DEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.yaw = 0.45;
      this.pitch = 0.08;
      this.clock = 0;
      this.isPaused = false;
      this.isRest = false;
      this.preset = 'squat';
      this.primaryMuscles = ['quadriceps', 'gluteus_maximus'];
      this.secondaryMuscles = ['hamstrings', 'calves', 'rectus_abdominis'];
      this._dragging = false;
      this._lastX = 0;
      this._bindTouchAndMouse();
      this._lastTs = performance.now();
      this._tick = this._tick.bind(this);
      requestAnimationFrame(this._tick);
    }

    setExerciseState({ preset, primaryMuscles, secondaryMuscles, isPaused, isRest }) {
      if (preset) this.preset = preset;
      if (primaryMuscles) this.primaryMuscles = primaryMuscles;
      if (secondaryMuscles) this.secondaryMuscles = secondaryMuscles;
      this.isPaused = Boolean(isPaused);
      this.isRest = Boolean(isRest);
    }

    _bindTouchAndMouse() {
      const start = (x) => {
        this._dragging = true;
        this._lastX = x;
      };
      const move = (x) => {
        if (!this._dragging) return;
        const dx = x - this._lastX;
        this._lastX = x;
        this.yaw += dx * 0.014;
      };
      const end = () => {
        this._dragging = false;
      };

      this.canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) start(e.touches[0].clientX);
      }, { passive: true });
      this.canvas.addEventListener('touchmove', (e) => {
        if (e.touches.length === 1) move(e.touches[0].clientX);
      }, { passive: true });
      this.canvas.addEventListener('touchend', end, { passive: true });

      this.canvas.addEventListener('mousedown', (e) => start(e.clientX));
      window.addEventListener('mousemove', (e) => move(e.clientX));
      window.addEventListener('mouseup', end);
    }

    _computePose(phase, rawClock) {
      const pose = {
        hipPos: [0, 0.05, 0],
        bodyPitch: 0,
        torsoLean: 0,
        thighL: [0, 0],
        thighR: [0, 0],
        kneeL: 0,
        kneeR: 0,
        armL: [0, 0],
        armR: [0, 0],
        elbowL: 0,
        elbowR: 0,
      };

      switch (this.preset) {
        case 'squat': {
          pose.hipPos = [0, 0.08 - phase * 0.36, -phase * 0.14];
          pose.torsoLean = phase * 0.42;
          pose.thighL = [-phase * 1.25, -0.12];
          pose.thighR = [-phase * 1.25, 0.12];
          pose.kneeL = phase * 1.32;
          pose.kneeR = phase * 1.32;
          pose.armL = [-phase * 1.35, 0];
          pose.armR = [-phase * 1.35, 0];
          pose.elbowL = -0.25;
          pose.elbowR = -0.25;
          break;
        }
        case 'wall_sit': {
          const p = 0.86 + phase * 0.06;
          pose.hipPos = [0, 0.08 - p * 0.34, -0.1];
          pose.thighL = [-p * 1.35, -0.06];
          pose.thighR = [-p * 1.35, 0.06];
          pose.kneeL = p * 1.35;
          pose.kneeR = p * 1.35;
          pose.armL = [-0.45, 0];
          pose.armR = [-0.45, 0];
          pose.elbowL = -1.1;
          pose.elbowR = -1.1;
          break;
        }
        case 'pushup': {
          pose.bodyPitch = 1.18;
          pose.hipPos = [0, -0.16 - phase * 0.18, 0];
          pose.armL = [-1.25 + phase * 0.55, -0.2];
          pose.armR = [-1.25 + phase * 0.55, 0.2];
          pose.elbowL = -phase * 1.2;
          pose.elbowR = -phase * 1.2;
          break;
        }
        case 'chair_dip': {
          pose.hipPos = [0, -0.08 - phase * 0.24, 0.05];
          pose.thighL = [-1.05, 0];
          pose.thighR = [-1.05, 0];
          pose.kneeL = 1.05;
          pose.kneeR = 1.05;
          pose.armL = [0.48 + phase * 0.42, 0];
          pose.armR = [0.48 + phase * 0.42, 0];
          pose.elbowL = -0.35 - phase * 1.05;
          pose.elbowR = -0.35 - phase * 1.05;
          break;
        }
        case 'plank': {
          pose.bodyPitch = 1.32;
          pose.hipPos = [0, -0.24 + phase * 0.02, 0];
          pose.armL = [-1.35, 0];
          pose.armR = [-1.35, 0];
          pose.elbowL = -1.3;
          pose.elbowR = -1.3;
          break;
        }
        case 'glute_bridge': {
          pose.bodyPitch = -1.32 + phase * 0.34;
          pose.hipPos = [0, -0.32 + phase * 0.24, 0];
          pose.thighL = [-0.72 - phase * 0.32, 0];
          pose.thighR = [-0.72 - phase * 0.32, 0];
          pose.kneeL = 1.72;
          pose.kneeR = 1.72;
          pose.armL = [0.25, -0.15];
          pose.armR = [0.25, 0.15];
          break;
        }
        case 'march_balance': {
          const sw = Math.sin(rawClock * 2.8);
          pose.thighL = [sw > 0 ? -sw * 1.15 : 0, 0];
          pose.kneeL = sw > 0 ? sw * 1.15 : 0;
          pose.thighR = [sw < 0 ? sw * 1.15 : 0, 0];
          pose.kneeR = sw < 0 ? -sw * 1.15 : 0;
          pose.armL = [-0.35, 0];
          pose.armR = [-0.35, 0];
          pose.elbowL = -0.45 - phase * 1.25;
          pose.elbowR = -0.45 - phase * 1.25;
          break;
        }
        case 'jumping_jack': {
          pose.hipPos = [0, 0.06 + phase * 0.12, 0];
          pose.thighL = [0, -phase * 0.44];
          pose.thighR = [0, phase * 0.44];
          pose.armL = [0, -phase * 2.55];
          pose.armR = [0, phase * 2.55];
          break;
        }
      }
      return pose;
    }

    _buildCapsules(pose) {
      const parts = [];
      const addPart = (a, b, radius, muscleId) => {
        parts.push({ a, b, radius, muscleId });
      };

      const xfBody = (pt) => add(rotX(pt, pose.bodyPitch), pose.hipPos);
      const xfTorso = (pt) => xfBody(add([0, 0.08, 0], rotX(pt, pose.torsoLean)));

      // Pelvis & Glutes
      addPart(xfBody([-0.14, 0, 0]), xfBody([0.14, 0, 0]), 0.11, 'bone');
      addPart(xfBody([-0.11, -0.02, -0.09]), xfBody([-0.11, 0.05, -0.1]), 0.115, 'gluteus_maximus');
      addPart(xfBody([0.11, -0.02, -0.09]), xfBody([0.11, 0.05, -0.1]), 0.115, 'gluteus_maximus');

      // Spine, Ribcage & Head
      addPart(xfTorso([0, 0.05, 0]), xfTorso([0, 0.54, 0]), 0.14, 'bone');
      addPart(xfTorso([0, 0.72, 0]), xfTorso([0, 0.78, 0]), 0.135, 'bone');

      // Pectorals (Chest)
      addPart(xfTorso([-0.13, 0.44, 0.1]), xfTorso([-0.04, 0.45, 0.11]), 0.088, 'pectorals');
      addPart(xfTorso([0.13, 0.44, 0.1]), xfTorso([0.04, 0.45, 0.11]), 0.088, 'pectorals');

      // Rectus Abdominis (6-pack Core) & Obliques
      addPart(xfTorso([0, 0.12, 0.1]), xfTorso([0, 0.34, 0.1]), 0.085, 'rectus_abdominis');
      addPart(xfTorso([-0.17, 0.14, 0.02]), xfTorso([-0.18, 0.32, 0.02]), 0.072, 'obliques');
      addPart(xfTorso([0.17, 0.14, 0.02]), xfTorso([0.18, 0.32, 0.02]), 0.072, 'obliques');

      // Latissimus Dorsi & Erector Spinae
      addPart(xfTorso([-0.14, 0.34, -0.09]), xfTorso([-0.1, 0.48, -0.09]), 0.085, 'latissimus_dorsi');
      addPart(xfTorso([0.14, 0.34, -0.09]), xfTorso([0.1, 0.48, -0.09]), 0.085, 'latissimus_dorsi');
      addPart(xfTorso([0, 0.1, -0.09]), xfTorso([0, 0.3, -0.09]), 0.075, 'erector_spinae');

      // Arms helper
      const buildArm = (side, angles, elbowAngle) => {
        const shoulderOrigin = [side * 0.27, 0.5, 0];
        const armVec = (pt) => {
          let r = rotX(pt, angles[0]);
          r = rotZ(r, angles[1]);
          return xfTorso(add(shoulderOrigin, r));
        };
        addPart(armVec([0, 0, 0]), armVec([side * 0.03, -0.04, 0]), 0.086, 'lateral_deltoids');
        addPart(armVec([0, -0.01, 0.045]), armVec([0, -0.06, 0.045]), 0.072, 'anterior_deltoids');
        addPart(armVec([0, -0.08, 0.03]), armVec([0, -0.25, 0.025]), 0.058, 'biceps');
        addPart(armVec([0, -0.08, -0.03]), armVec([0, -0.25, -0.025]), 0.058, 'triceps');

        const elbowOrigin = [0, -0.29, 0];
        const foreVec = (pt) => armVec(add(elbowOrigin, rotX(pt, elbowAngle)));
        addPart(foreVec([0, 0, 0]), foreVec([0, -0.26, 0]), 0.048, 'bone');
      };
      buildArm(-1, pose.armL, pose.elbowL);
      buildArm(1, pose.armR, pose.elbowR);

      // Legs helper
      const buildLeg = (side, thighAngles, kneeAngle) => {
        const hipOrigin = [side * 0.13, -0.04, 0];
        const thighVec = (pt) => {
          let r = rotX(pt, thighAngles[0]);
          r = rotZ(r, thighAngles[1]);
          return xfBody(add(hipOrigin, r));
        };
        addPart(thighVec([0, -0.08, 0.035]), thighVec([0, -0.36, 0.03]), 0.088, 'quadriceps');
        addPart(thighVec([0, -0.08, -0.035]), thighVec([0, -0.36, -0.03]), 0.082, 'hamstrings');

        const kneeOrigin = [0, -0.41, 0];
        const shinVec = (pt) => thighVec(add(kneeOrigin, rotX(pt, kneeAngle)));
        addPart(shinVec([0, 0, 0.015]), shinVec([0, -0.38, 0.015]), 0.055, 'bone');
        addPart(shinVec([0, -0.07, -0.035]), shinVec([0, -0.28, -0.03]), 0.068, 'calves');
        addPart(shinVec([0, -0.4, -0.02]), shinVec([0, -0.4, 0.13]), 0.052, 'bone');
      };
      buildLeg(-1, pose.thighL, pose.kneeL);
      buildLeg(1, pose.thighR, pose.kneeR);

      return parts;
    }

    _project(pt, w, h) {
      let v = rotY(pt, this.yaw);
      v = rotX(v, this.pitch);
      const camDist = 2.65;
      const z = camDist - v[2];
      const scale = (Math.min(w, h) * 1.18) / Math.max(0.4, z);
      return {
        x: w * 0.5 + v[0] * scale,
        y: h * 0.54 - v[1] * scale,
        z: v[2],
        scale,
      };
    }

    _tick(ts) {
      const dt = Math.min(0.05, (ts - this._lastTs) / 1000);
      this._lastTs = ts;
      if (!this.isPaused) this.clock += dt;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = this.canvas.getBoundingClientRect();
      const cw = Math.max(260, Math.floor(rect.width * dpr));
      const ch = Math.max(220, Math.floor(rect.height * dpr));
      if (this.canvas.width !== cw || this.canvas.height !== ch) {
        this.canvas.width = cw;
        this.canvas.height = ch;
      }

      const ctx = this.ctx;
      ctx.clearRect(0, 0, cw, ch);

      // Subtle anatomical studio radial backdrop
      const bgGrad = ctx.createRadialGradient(cw * 0.5, ch * 0.5, 10, cw * 0.5, ch * 0.5, cw * 0.65);
      bgGrad.addColorStop(0, '#141B2D');
      bgGrad.addColorStop(1, '#090B10');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cw, ch);

      // Studio floor perspective ellipse
      ctx.save();
      ctx.strokeStyle = 'rgba(58, 69, 94, 0.55)';
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      ctx.ellipse(cw * 0.5, ch * 0.87, cw * 0.28, ch * 0.06, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const phase = (Math.sin(this.clock * 2.5) + 1) * 0.5;
      const pose = this._computePose(phase, this.clock);
      const capsules = this._buildCapsules(pose);

      // Project & depth-sort back-to-front (Painter's algorithm)
      const projected = capsules.map((c) => {
        const pa = this._project(c.a, cw, ch);
        const pb = this._project(c.b, cw, ch);
        return {
          ...c,
          pa,
          pb,
          depth: (pa.z + pb.z) * 0.5,
        };
      });
      projected.sort((x, y) => x.depth - y.depth);

      const pulse = this.isRest ? 0.25 : 0.55 + phase * 0.45;

      for (const seg of projected) {
        const isPrimary = this.primaryMuscles.includes(seg.muscleId);
        const isSecondary = this.secondaryMuscles.includes(seg.muscleId);
        const rPx = Math.max(4, seg.radius * ((seg.pa.scale + seg.pb.scale) * 0.5));

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineWidth = rPx * 2;

        if (isPrimary) {
          ctx.shadowColor = `rgba(255, 42, 60, ${0.75 * pulse})`;
          ctx.shadowBlur = 22 * dpr;
          ctx.strokeStyle = '#FF2A3C';
        } else if (isSecondary) {
          ctx.shadowColor = `rgba(255, 140, 26, ${0.65 * pulse})`;
          ctx.shadowBlur = 16 * dpr;
          ctx.strokeStyle = '#FF8C1A';
        } else if (seg.muscleId === 'bone') {
          ctx.strokeStyle = '#2B354D';
        } else {
          ctx.strokeStyle = '#3B4764';
        }

        ctx.beginPath();
        ctx.moveTo(seg.pa.x, seg.pa.y);
        ctx.lineTo(seg.pb.x, seg.pb.y);
        ctx.stroke();

        // Specular anatomical highlight strip along muscle belly
        ctx.shadowBlur = 0;
        ctx.lineWidth = Math.max(2, rPx * 0.55);
        ctx.strokeStyle = isPrimary
          ? 'rgba(255, 190, 195, 0.55)'
          : isSecondary
          ? 'rgba(255, 220, 175, 0.45)'
          : 'rgba(180, 198, 232, 0.16)';
        ctx.beginPath();
        ctx.moveTo(seg.pa.x - rPx * 0.18, seg.pa.y - rPx * 0.18);
        ctx.lineTo(seg.pb.x - rPx * 0.18, seg.pb.y - rPx * 0.18);
        ctx.stroke();
        ctx.restore();
      }

      requestAnimationFrame(this._tick);
    }
  }

  global.Anatomy3DEngine = Anatomy3DEngine;
})(window);
