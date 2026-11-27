import React, { useEffect, useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import { ResizeMode, Video } from 'expo-av';
import * as THREE from 'three';
import { Exercise, MuscleId } from '../../types/fitness';
import { resolveCachedAnimationAsset } from '../../services/animationCacheService';
import { DarkTheme } from '../../theme/darkTheme';

interface Anatomical3DViewportProps {
  exercise: Exercise;
  isPaused: boolean;
  isRestPhase: boolean;
}

interface BodyRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftThigh: THREE.Group;
  rightThigh: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  muscleMaterials: Map<MuscleId, THREE.MeshStandardMaterial[]>;
}

/**
 * Hybrid Mobile 3D Anatomical Animation Engine:
 * 1. Checks local 60 MB LRU cache (`animationCacheService`) for pre-rendered MP4 loops from Firebase Storage.
 * 2. Simultaneously runs a real-time 60 FPS OpenGL ES (`expo-gl` + `Three.js`) articulated human musculoskeletal
 *    figure with touch-drag 360° camera orbit, illuminating Primary Muscles in Crimson Red (#FF2A3C) and
 *    Secondary Stabilizer Muscles in Solar Orange (#FF8C1A) synchronized to contraction phase!
 */
export const Anatomical3DViewport: React.FC<Anatomical3DViewportProps> = ({
  exercise,
  isPaused,
  isRestPhase,
}) => {
  const [cachedMp4Uri, setCachedMp4Uri] = useState<string | null>(null);
  const [useInteractive3D, setUseInteractive3D] = useState<boolean>(true);
  const yawOffsetRef = useRef<number>(0.42);
  const animFrameRef = useRef<number | null>(null);
  const exerciseRef = useRef<Exercise>(exercise);
  const pausedRef = useRef<boolean>(isPaused);
  const restRef = useRef<boolean>(isRestPhase);

  exerciseRef.current = exercise;
  pausedRef.current = isPaused;
  restRef.current = isRestPhase;

  useEffect(() => {
    let active = true;
    resolveCachedAnimationAsset(exercise.mp4StoragePath).then((uri) => {
      if (active) setCachedMp4Uri(uri);
    });
    return () => {
      active = false;
    };
  }, [exercise.id, exercise.mp4StoragePath]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  // Touch drag to rotate anatomical model 360 degrees on mobile screen
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4,
      onPanResponderMove: (_, gestureState) => {
        yawOffsetRef.current += gestureState.vx * 0.09;
      },
    })
  ).current;

  const buildAnatomicalRig = (scene: THREE.Scene): BodyRig => {
    const muscleMaterials = new Map<MuscleId, THREE.MeshStandardMaterial[]>();

    const registerMat = (id: MuscleId): THREE.MeshStandardMaterial => {
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(DarkTheme.colors.muscleNeutral),
        roughness: 0.38,
        metalness: 0.15,
      });
      const existing = muscleMaterials.get(id) ?? [];
      existing.push(mat);
      muscleMaterials.set(id, existing);
      return mat;
    };

    const boneMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#283147'),
      roughness: 0.55,
    });

    const root = new THREE.Group();
    const hips = new THREE.Group();
    hips.position.y = 0.05;
    root.add(hips);

    // Pelvis + Gluteus Maximus
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.26), boneMat);
    hips.add(pelvis);
    const gluteL = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 14),
      registerMat('gluteus_maximus')
    );
    gluteL.position.set(-0.12, -0.02, -0.11);
    const gluteR = gluteL.clone();
    gluteR.material = registerMat('gluteus_maximus');
    gluteR.position.set(0.12, -0.02, -0.11);
    hips.add(gluteL, gluteR);

    // Torso + Pectorals + Abs + Obliques + Lats + Erector Spinae
    const torso = new THREE.Group();
    torso.position.y = 0.12;
    hips.add(torso);

    const ribcage = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.26), boneMat);
    ribcage.position.y = 0.32;
    torso.add(ribcage);

    const pecL = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, 0.18, 0.09),
      registerMat('pectorals')
    );
    pecL.position.set(-0.12, 0.48, 0.13);
    const pecR = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, 0.18, 0.09),
      registerMat('pectorals')
    );
    pecR.position.set(0.12, 0.48, 0.13);

    const abs = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.3, 0.08),
      registerMat('rectus_abdominis')
    );
    abs.position.set(0, 0.21, 0.13);

    const obliqL = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.26, 0.22),
      registerMat('obliques')
    );
    obliqL.position.set(-0.24, 0.2, 0);
    const obliqR = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.26, 0.22),
      registerMat('obliques')
    );
    obliqR.position.set(0.24, 0.2, 0);

    const lats = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.28, 0.08),
      registerMat('latissimus_dorsi')
    );
    lats.position.set(0, 0.44, -0.13);

    const erectors = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.28, 0.08),
      registerMat('erector_spinae')
    );
    erectors.position.set(0, 0.18, -0.13);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 16), boneMat);
    head.position.set(0, 0.8, 0);
    torso.add(pecL, pecR, abs, obliqL, obliqR, lats, erectors, head);

    // Arms (Anterior/Lateral Delts, Biceps, Triceps)
    const buildArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.33, 0.56, 0);
      const latDelt = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 14, 12),
        registerMat('lateral_deltoids')
      );
      const antDelt = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 14, 12),
        registerMat('anterior_deltoids')
      );
      antDelt.position.set(0, -0.01, 0.05);

      const bicep = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.055, 0.28, 12),
        registerMat('biceps')
      );
      bicep.position.set(0, -0.18, 0.03);

      const tricep = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.055, 0.28, 12),
        registerMat('triceps')
      );
      tricep.position.set(0, -0.18, -0.03);

      const forearm = new THREE.Group();
      forearm.position.set(0, -0.34, 0);
      const radiusMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.042, 0.28, 12),
        boneMat
      );
      radiusMesh.position.y = -0.14;
      forearm.add(radiusMesh);

      shoulder.add(latDelt, antDelt, bicep, tricep, forearm);
      torso.add(shoulder);
      return { shoulder, forearm };
    };

    const armL = buildArm(-1);
    const armR = buildArm(1);

    // Legs (Quadriceps, Hamstrings, Calves)
    const buildLeg = (side: -1 | 1) => {
      const thigh = new THREE.Group();
      thigh.position.set(side * 0.14, -0.06, 0);

      const quad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.075, 0.42, 14),
        registerMat('quadriceps')
      );
      quad.position.set(0, -0.22, 0.035);

      const ham = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.07, 0.42, 14),
        registerMat('hamstrings')
      );
      ham.position.set(0, -0.22, -0.035);

      const shin = new THREE.Group();
      shin.position.set(0, -0.45, 0);
      const tibia = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.05, 0.42, 12),
        boneMat
      );
      tibia.position.set(0, -0.21, 0.02);

      const calf = new THREE.Mesh(
        new THREE.CylinderGeometry(0.078, 0.045, 0.36, 12),
        registerMat('calves')
      );
      calf.position.set(0, -0.18, -0.035);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.24), boneMat);
      foot.position.set(0, -0.43, 0.05);

      shin.add(tibia, calf, foot);
      thigh.add(quad, ham, shin);
      hips.add(thigh);
      return { thigh, shin };
    };

    const legL = buildLeg(-1);
    const legR = buildLeg(1);

    scene.add(root);
    return {
      root,
      hips,
      torso,
      leftArm: armL.shoulder,
      rightArm: armR.shoulder,
      leftForearm: armL.forearm,
      rightForearm: armR.forearm,
      leftThigh: legL.thigh,
      rightThigh: legR.thigh,
      leftShin: legL.shin,
      rightShin: legR.shin,
      muscleMaterials,
    };
  };

  const onContextCreate = async (gl: ExpoWebGLRenderingContext) => {
    const renderer = new THREE.WebGLRenderer({ context: gl as unknown as WebGLRenderingContext });
    renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);
    renderer.setClearColor(0x090b10, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      gl.drawingBufferWidth / Math.max(1, gl.drawingBufferHeight),
      0.1,
      50
    );
    camera.position.set(0, 0.22, 3.1);
    camera.lookAt(0, 0.05, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(2.5, 4, 3);
    scene.add(keyLight);

    // Subtle studio floor ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.72, 36),
      new THREE.MeshBasicMaterial({ color: 0x2a334a, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.88;
    scene.add(ring);

    const rig = buildAnatomicalRig(scene);
    let clockSec = 0;
    let lastMs = Date.now();

    const primaryColor = new THREE.Color(DarkTheme.colors.musclePrimary);
    const secondaryColor = new THREE.Color(DarkTheme.colors.muscleSecondary);
    const neutralColor = new THREE.Color(DarkTheme.colors.muscleNeutral);
    const blackColor = new THREE.Color(0x000000);

    const renderLoop = () => {
      animFrameRef.current = requestAnimationFrame(renderLoop);
      const now = Date.now();
      const dt = Math.min(0.05, (now - lastMs) / 1000);
      lastMs = now;

      if (!pausedRef.current) {
        clockSec += dt;
      }

      const activeEx = exerciseRef.current;
      const phase = (Math.sin(clockSec * 2.4) + 1) * 0.5; // Smooth 0..1 contraction wave

      // Reset pose baseline
      rig.root.rotation.set(0, yawOffsetRef.current, 0);
      rig.hips.position.set(0, 0.05, 0);
      rig.hips.rotation.set(0, 0, 0);
      rig.torso.rotation.set(0, 0, 0);
      rig.leftArm.rotation.set(0, 0, 0);
      rig.rightArm.rotation.set(0, 0, 0);
      rig.leftForearm.rotation.set(0, 0, 0);
      rig.rightForearm.rotation.set(0, 0, 0);
      rig.leftThigh.rotation.set(0, 0, 0);
      rig.rightThigh.rotation.set(0, 0, 0);
      rig.leftShin.rotation.set(0, 0, 0);
      rig.rightShin.rotation.set(0, 0, 0);

      // Apply biomechanically accurate joint kinematics per preset
      switch (activeEx.kinematicPreset) {
        case 'squat': {
          const depth = phase;
          rig.hips.position.y = 0.05 - depth * 0.36;
          rig.hips.position.z = -depth * 0.14;
          rig.torso.rotation.x = depth * 0.38;
          rig.leftThigh.rotation.x = -depth * 1.25;
          rig.rightThigh.rotation.x = -depth * 1.25;
          rig.leftShin.rotation.x = depth * 1.3;
          rig.rightShin.rotation.x = depth * 1.3;
          rig.leftArm.rotation.x = -depth * 1.35;
          rig.rightArm.rotation.x = -depth * 1.35;
          break;
        }
        case 'wall_sit': {
          const microPulse = 0.85 + phase * 0.08;
          rig.hips.position.y = 0.05 - microPulse * 0.34;
          rig.leftThigh.rotation.x = -microPulse * 1.35;
          rig.rightThigh.rotation.x = -microPulse * 1.35;
          rig.leftShin.rotation.x = microPulse * 1.35;
          rig.rightShin.rotation.x = microPulse * 1.35;
          rig.leftArm.rotation.x = -0.4;
          rig.rightArm.rotation.x = -0.4;
          rig.leftForearm.rotation.x = -1.1;
          rig.rightForearm.rotation.x = -1.1;
          break;
        }
        case 'pushup': {
          rig.hips.rotation.x = 1.18;
          rig.hips.position.y = -0.25 - phase * 0.16;
          rig.leftArm.rotation.x = -1.2 + phase * 0.55;
          rig.rightArm.rotation.x = -1.2 + phase * 0.55;
          rig.leftForearm.rotation.x = -phase * 1.15;
          rig.rightForearm.rotation.x = -phase * 1.15;
          break;
        }
        case 'chair_dip': {
          rig.hips.position.y = -0.15 - phase * 0.24;
          rig.leftThigh.rotation.x = -1.05;
          rig.rightThigh.rotation.x = -1.05;
          rig.leftShin.rotation.x = 1.05;
          rig.rightShin.rotation.x = 1.05;
          rig.leftArm.rotation.x = 0.45 + phase * 0.45;
          rig.rightArm.rotation.x = 0.45 + phase * 0.45;
          rig.leftForearm.rotation.x = -0.35 - phase * 1.05;
          rig.rightForearm.rotation.x = -0.35 - phase * 1.05;
          break;
        }
        case 'plank': {
          rig.hips.rotation.x = 1.32;
          rig.hips.position.y = -0.35 + phase * 0.02;
          rig.leftArm.rotation.x = -1.35;
          rig.rightArm.rotation.x = -1.35;
          rig.leftForearm.rotation.x = -1.3;
          rig.rightForearm.rotation.x = -1.3;
          break;
        }
        case 'glute_bridge': {
          rig.hips.rotation.x = -1.35 + phase * 0.35;
          rig.hips.position.y = -0.48 + phase * 0.26;
          rig.leftThigh.rotation.x = -0.75 - phase * 0.3;
          rig.rightThigh.rotation.x = -0.75 - phase * 0.3;
          rig.leftShin.rotation.x = 1.75;
          rig.rightShin.rotation.x = 1.75;
          break;
        }
        case 'march_balance': {
          const swing = Math.sin(clockSec * 2.8);
          rig.leftThigh.rotation.x = swing > 0 ? -swing * 1.1 : 0;
          rig.leftShin.rotation.x = swing > 0 ? swing * 1.1 : 0;
          rig.rightThigh.rotation.x = swing < 0 ? swing * 1.1 : 0;
          rig.rightShin.rotation.x = swing < 0 ? -swing * 1.1 : 0;
          rig.leftArm.rotation.x = -0.35;
          rig.rightArm.rotation.x = -0.35;
          rig.leftForearm.rotation.x = -0.5 - phase * 1.2;
          rig.rightForearm.rotation.x = -0.5 - phase * 1.2;
          break;
        }
        case 'jumping_jack': {
          rig.hips.position.y = 0.05 + phase * 0.11;
          rig.leftThigh.rotation.z = -phase * 0.42;
          rig.rightThigh.rotation.z = phase * 0.42;
          rig.leftArm.rotation.z = -phase * 2.5;
          rig.rightArm.rotation.z = phase * 2.5;
          break;
        }
      }

      // Dynamic Anatomical Muscle Illumination (Red = Primary, Orange = Secondary)
      const glowPulse = restRef.current ? 0.15 : 0.45 + phase * 0.55;
      rig.muscleMaterials.forEach((mats, muscleId) => {
        const isPrimary = activeEx.primaryMuscles.includes(muscleId);
        const isSecondary = activeEx.secondaryMuscles.includes(muscleId);
        for (const mat of mats) {
          if (isPrimary) {
            mat.color.copy(primaryColor);
            mat.emissive.copy(primaryColor);
            mat.emissiveIntensity = glowPulse * 0.75;
          } else if (isSecondary) {
            mat.color.copy(secondaryColor);
            mat.emissive.copy(secondaryColor);
            mat.emissiveIntensity = glowPulse * 0.5;
          } else {
            mat.color.copy(neutralColor);
            mat.emissive.copy(blackColor);
            mat.emissiveIntensity = 0;
          }
        }
      });

      renderer.render(scene, camera);
      gl.endFrameEXP();
    };

    renderLoop();
  };

  return (
    <View style={styles.wrapper} {...panResponder.panHandlers}>
      {cachedMp4Uri && !useInteractive3D ? (
        <Video
          source={{ uri: cachedMp4Uri }}
          style={styles.canvas}
          resizeMode={ResizeMode.CONTAIN}
          isLooping
          isMuted
          shouldPlay={!isPaused}
        />
      ) : (
        <GLView style={styles.canvas} onContextCreate={onContextCreate} />
      )}

      {/* Muscle Legend Pill Overlay */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: DarkTheme.colors.musclePrimary }]} />
          <Text style={styles.legendText}>Primary Muscle</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: DarkTheme.colors.muscleSecondary }]} />
          <Text style={styles.legendText}>Secondary</Text>
        </View>
        <Text
          style={styles.rotateHint}
          onPress={() => cachedMp4Uri && setUseInteractive3D((v) => !v)}
        >
          Swipe 360°
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    height: 295,
    width: '100%',
    borderRadius: DarkTheme.radii.lg,
    overflow: 'hidden',
    backgroundColor: DarkTheme.colors.background,
    borderWidth: 1.5,
    borderColor: DarkTheme.colors.border,
  },
  canvas: {
    flex: 1,
  },
  legendRow: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(9, 11, 16, 0.82)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: DarkTheme.radii.pill,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    marginRight: 6,
  },
  legendText: {
    color: DarkTheme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  rotateHint: {
    color: DarkTheme.colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
});
