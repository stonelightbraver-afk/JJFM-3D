function JJPlayerFactory(scene){
      function createFaceTexture(skinHex, hairHex, hasBeard) {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext('2d');

        const baseCol = '#' + skinHex.toString(16).padStart(6, '0');
        const hairCol = '#' + hairHex.toString(16).padStart(6, '0');

        // Base natural skin tone with subtle warm/cool cheek & forehead shading
        ctx.fillStyle = baseCol;
        ctx.fillRect(0, 0, 512, 512);

        // Soft cheek & nose bridge warmth (front of SphereGeometry is centered at u=0.25 or u=0.5 depending on rotation; we align face at x=256)
        const cheekL = ctx.createRadialGradient(204, 282, 4, 204, 282, 44);
        cheekL.addColorStop(0, 'rgba(210, 105, 90, 0.20)');
        cheekL.addColorStop(1, 'rgba(210, 105, 90, 0)');
        ctx.fillStyle = cheekL;
        ctx.fillRect(150, 230, 110, 110);

        const cheekR = ctx.createRadialGradient(308, 282, 4, 308, 282, 44);
        cheekR.addColorStop(0, 'rgba(210, 105, 90, 0.20)');
        cheekR.addColorStop(1, 'rgba(210, 105, 90, 0)');
        ctx.fillStyle = cheekR;
        ctx.fillRect(250, 230, 110, 110);

        // Subtle under-eye & eye-socket ambient occlusion
        [218, 294].forEach(ex => {
          const sock = ctx.createRadialGradient(ex, 244, 4, ex, 244, 26);
          sock.addColorStop(0, 'rgba(70, 40, 25, 0.26)');
          sock.addColorStop(1, 'rgba(70, 40, 25, 0)');
          ctx.fillStyle = sock;
          ctx.beginPath();
          ctx.arc(ex, 244, 26, 0, Math.PI * 2);
          ctx.fill();

          // Almond-shaped realistic eye
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.ellipse(ex, 244, 14, 7.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Iris & pupil
          ctx.fillStyle = '#2b1d14';
          ctx.beginPath();
          ctx.arc(ex, 244, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#09090b';
          ctx.beginPath();
          ctx.arc(ex, 244, 3.2, 0, Math.PI * 2);
          ctx.fill();
          // Eye catchlight
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath();
          ctx.arc(ex + 2, 241.5, 1.8, 0, Math.PI * 2);
          ctx.fill();

          // Upper eyelid lash line
          ctx.strokeStyle = '#18181b';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(ex - 15, 243);
          ctx.quadraticCurveTo(ex, 234, ex + 15, 244);
          ctx.stroke();

          // Natural sculpted eyebrow
          ctx.strokeStyle = hairCol;
          ctx.lineWidth = 5.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ex - 17, 224);
          ctx.quadraticCurveTo(ex, 217, ex + 17, 223);
          ctx.stroke();
        });

        // Subtle nose shadow & nostrils
        ctx.strokeStyle = 'rgba(85, 50, 35, 0.28)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(256, 244);
        ctx.lineTo(252, 286);
        ctx.quadraticCurveTo(256, 293, 260, 286);
        ctx.stroke();

        // Natural lips
        ctx.fillStyle = 'rgba(165, 88, 78, 0.65)';
        ctx.beginPath();
        ctx.moveTo(234, 322);
        ctx.quadraticCurveTo(256, 314, 278, 322);
        ctx.quadraticCurveTo(256, 333, 234, 322);
        ctx.fill();
        ctx.strokeStyle = 'rgba(95, 45, 40, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(235, 322);
        ctx.quadraticCurveTo(256, 325, 277, 322);
        ctx.stroke();

        // Optional athletic beard / jawline stubble
        if (hasBeard) {
          const beard = ctx.createRadialGradient(256, 344, 10, 256, 344, 62);
          beard.addColorStop(0, 'rgba(28, 22, 18, 0.42)');
          beard.addColorStop(0.7, 'rgba(28, 22, 18, 0.18)');
          beard.addColorStop(1, 'rgba(28, 22, 18, 0)');
          ctx.fillStyle = beard;
          ctx.fillRect(190, 290, 132, 110);
        }

        // Hairline shading at top & back of scalp
        const scalpGrad = ctx.createLinearGradient(0, 0, 0, 200);
        scalpGrad.addColorStop(0, hairCol);
        scalpGrad.addColorStop(0.68, hairCol);
        scalpGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = scalpGrad;
        ctx.fillRect(0, 0, 512, 195);

        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        return tex;
      }

      function createJerseyWrapTexture(bgColor, accentColor, trimColor, numberText, playerName) {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext('2d');

        // Rich vertical gradient on athletic jersey fabric
        const grad = ctx.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0, bgColor);
        grad.addColorStop(1, accentColor);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 512);

        // Breathable mesh micro-dot pattern
        ctx.fillStyle = 'rgba(255,255,255,0.045)';
        for (let y = 0; y < 512; y += 8) {
          for (let x = (y % 16 === 0 ? 0 : 4); x < 512; x += 8) {
            ctx.fillRect(x, y, 2, 2);
          }
        }

        // Athletic side gusset panels
        ctx.fillStyle = accentColor;
        ctx.fillRect(110, 0, 36, 512);
        ctx.fillRect(366, 0, 36, 512);
        ctx.fillStyle = trimColor;
        ctx.fillRect(126, 0, 4, 512);
        ctx.fillRect(382, 0, 4, 512);

        // Subtle diagonal pro-kit jacquard chevrons
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        for (let i = -512; i < 1024; i += 36) {
          ctx.beginPath();
          ctx.moveTo(i, 0); ctx.lineTo(i + 14, 0);
          ctx.lineTo(i - 120, 512); ctx.lineTo(i - 134, 512);
          ctx.closePath(); ctx.fill();
        }

        // Collar & bottom hem trim
        ctx.fillStyle = trimColor;
        ctx.fillRect(0, 0, 512, 26);
        ctx.fillRect(0, 488, 512, 24);

        // FRONT (+Z around x=0/512): V-neck shadow, sponsor band, golden club shield
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillRect(0, 214, 58, 34);
        ctx.fillRect(454, 214, 58, 34);
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 20px Inter, Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('PRO', 6, 237);
        ctx.textAlign = 'right';
        ctx.fillText('FC', 506, 237);

        // Club Shield on left chest (x ≈ 42)
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(42, 112); ctx.lineTo(58, 120); ctx.lineTo(54, 146); ctx.lineTo(42, 158);
        ctx.lineTo(30, 146); ctx.lineTo(26, 120); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(42, 134, 9, 0, Math.PI * 2);
        ctx.fill();

        // BACK (-Z centered at x=256): Player name + outlined jersey number
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 34px "PingFang SC", Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 4;
        ctx.fillText(playerName, 256, 108);

        ctx.font = '900 178px Inter, Arial, sans-serif';
        ctx.strokeStyle = 'rgba(0,0,0,0.48)';
        ctx.lineWidth = 10;
        ctx.strokeText(String(numberText), 256, 286);
        ctx.fillText(String(numberText), 256, 286);

        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 8;
        return tex;
      }
      const SHARED_GEOS = (() => {
        const torsoProfile = [
          new THREE.Vector2(0.185, 0.00), new THREE.Vector2(0.172, 0.14),
          new THREE.Vector2(0.195, 0.30), new THREE.Vector2(0.232, 0.45),
          new THREE.Vector2(0.242, 0.55), new THREE.Vector2(0.180, 0.61),
          new THREE.Vector2(0.088, 0.64)
        ];
        const armUpperProfile = [
          new THREE.Vector2(0.048, -0.34), new THREE.Vector2(0.058, -0.22),
          new THREE.Vector2(0.064, -0.10), new THREE.Vector2(0.062, 0.0)
        ];
        const forearmProfile = [
          new THREE.Vector2(0.034, -0.30), new THREE.Vector2(0.044, -0.18),
          new THREE.Vector2(0.052, -0.06), new THREE.Vector2(0.048, 0.0)
        ];
        const thighProfile = [
          new THREE.Vector2(0.062, -0.50), new THREE.Vector2(0.074, -0.38),
          new THREE.Vector2(0.096, -0.24), new THREE.Vector2(0.105, -0.10),
          new THREE.Vector2(0.100, 0.0)
        ];
        const calfProfile = [
          new THREE.Vector2(0.042, -0.47), new THREE.Vector2(0.052, -0.36),
          new THREE.Vector2(0.076, -0.20), new THREE.Vector2(0.072, -0.07),
          new THREE.Vector2(0.062, 0.0)
        ];
        return {
          shadow: new THREE.CircleGeometry(0.62, 16),
          pelvis: new THREE.CylinderGeometry(0.185, 0.205, 0.18, 18),
          chest: new THREE.LatheGeometry(torsoProfile, 22),
          shoulders: new THREE.SphereGeometry(0.22, 16, 12),
          collar: new THREE.TorusGeometry(0.092, 0.022, 8, 16),
          neck: new THREE.CylinderGeometry(0.056, 0.072, 0.13, 12),
          head: new THREE.SphereGeometry(0.132, 22, 16),
          nose: new THREE.ConeGeometry(0.017, 0.048, 7),
          ear: new THREE.SphereGeometry(0.024, 8, 6),
          hairCap: new THREE.SphereGeometry(0.139, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
          tuft: new THREE.SphereGeometry(0.06, 10, 8),
          bun: new THREE.SphereGeometry(0.056, 10, 8),
          band: new THREE.TorusGeometry(0.12, 0.012, 6, 18),
          deltoid: new THREE.SphereGeometry(0.072, 12, 10),
          sleeve: new THREE.CylinderGeometry(0.072, 0.066, 0.20, 14),
          cuff: new THREE.TorusGeometry(0.065, 0.009, 6, 14),
          armUpper: new THREE.LatheGeometry(armUpperProfile, 12),
          elbow: new THREE.SphereGeometry(0.048, 10, 8),
          forearm: new THREE.LatheGeometry(forearmProfile, 12),
          wrist: new THREE.CylinderGeometry(0.038, 0.038, 0.048, 10),
          hand: new THREE.SphereGeometry(0.042, 10, 8),
          glove: new THREE.SphereGeometry(0.068, 10, 8),
          shortsLeg: new THREE.CylinderGeometry(0.108, 0.114, 0.30, 14),
          thigh: new THREE.LatheGeometry(thighProfile, 14),
          knee: new THREE.SphereGeometry(0.064, 12, 10),
          sockBand: new THREE.CylinderGeometry(0.072, 0.070, 0.06, 14),
          calf: new THREE.LatheGeometry(calfProfile, 14),
          heel: new THREE.SphereGeometry(0.058, 10, 8),
          forefoot: new THREE.SphereGeometry(0.062, 12, 10),
          bootAccent: new THREE.BoxGeometry(0.118, 0.02, 0.13),
          sole: new THREE.BoxGeometry(0.106, 0.02, 0.28),
          stud: new THREE.CylinderGeometry(0.01, 0.007, 0.022, 6),
          shadowMat: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }),
          soleMat: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 }),
          studMat: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 }),
          sockBandMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
        };
      })();
      function createPlayerMesh(team, info) {
        const group = new THREE.Group();
        const isBlue = team === 'blue';

        const jerseyHex = info.isGK ? (isBlue ? '#eab308' : '#0d9488') : (isBlue ? '#2563eb' : '#dc2626');
        const accentHex = info.isGK ? '#1e293b' : (isBlue ? '#1e40af' : '#991b1b');
        const trimHex = isBlue ? '#f8fafc' : '#fef08a';
        const shortsColor = info.isGK ? 0x111827 : (isBlue ? 0xf8fafc : 0x111827);
        const sockColor = info.isGK ? 0x1e293b : (isBlue ? 0x1d4ed8 : 0xb91c1c);

        const jerseyTex = createJerseyWrapTexture(jerseyHex, accentHex, trimHex, info.num, info.name);
        const torsoMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.65, metalness: 0.04 });
        const sleeveMat = new THREE.MeshStandardMaterial({ color: jerseyHex, roughness: 0.65 });
        const shortsMat = new THREE.MeshStandardMaterial({ color: shortsColor, roughness: 0.7 });
        const sockMat = new THREE.MeshStandardMaterial({ color: sockColor, roughness: 0.72 });
        const sockBandMat = SHARED_GEOS.sockBandMat;
        const skinMat = new THREE.MeshStandardMaterial({ color: info.skin, roughness: 0.58 });
        const hairMat = new THREE.MeshStandardMaterial({ color: info.hair, roughness: 0.75 });
        const bootMat = new THREE.MeshStandardMaterial({ color: info.boot, roughness: 0.35, metalness: 0.15 });
        const soleMat = SHARED_GEOS.soleMat;
        const studMat = SHARED_GEOS.studMat;
        const gloveMat = new THREE.MeshStandardMaterial({ color: isBlue ? 0x38bdf8 : 0xfbbf24, roughness: 0.5 });

        const pShadow = new THREE.Mesh(SHARED_GEOS.shadow, SHARED_GEOS.shadowMat);
        pShadow.rotation.x = -Math.PI / 2;
        pShadow.position.y = 0.025;
        group.add(pShadow);

        const bodyRoot = new THREE.Group();
        group.add(bodyRoot);

        // LIFELIKE 1:7.8 PRO-ATHLETE ANATOMICAL PROPORTIONS (shared geometries for 22-player 60fps)
        const faceTex = createFaceTexture(info.skin, info.hair, info.num === 4 || info.num === 3 || info.num === 9 || info.num === 6);
        const headMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.56, metalness: 0.02 });

        const pelvis = new THREE.Mesh(SHARED_GEOS.pelvis, shortsMat);
        pelvis.scale.set(1.14, 1, 0.72);
        pelvis.position.y = 1.11;
        pelvis.castShadow = true;
        bodyRoot.add(pelvis);

        const upperBody = new THREE.Group();
        upperBody.position.set(0, 1.17, 0);
        bodyRoot.add(upperBody);

        const chest = new THREE.Mesh(SHARED_GEOS.chest, torsoMat);
        chest.scale.set(1.12, 1, 0.68);
        chest.rotation.y = Math.PI / 2;
        chest.castShadow = true;
        upperBody.add(chest);

        const shoulders = new THREE.Mesh(SHARED_GEOS.shoulders, sleeveMat);
        shoulders.scale.set(1.32, 0.34, 0.66);
        shoulders.position.y = 0.56;
        shoulders.castShadow = true;
        upperBody.add(shoulders);

        const collar = new THREE.Mesh(SHARED_GEOS.collar, sockBandMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.635;
        upperBody.add(collar);

        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0.64, 0);
        upperBody.add(headGroup);

        const neck = new THREE.Mesh(SHARED_GEOS.neck, skinMat);
        neck.position.y = 0.06;
        headGroup.add(neck);

        const head = new THREE.Mesh(SHARED_GEOS.head, headMat);
        head.scale.set(0.86, 1.12, 0.96);
        head.rotation.y = -Math.PI / 2;
        head.position.y = 0.235;
        head.castShadow = true;
        headGroup.add(head);

        const nose = new THREE.Mesh(SHARED_GEOS.nose, skinMat);
        nose.rotation.x = Math.PI * 0.44;
        nose.position.set(0, 0.228, 0.128);
        headGroup.add(nose);

        [-0.114, 0.114].forEach(ex => {
          const ear = new THREE.Mesh(SHARED_GEOS.ear, skinMat);
          ear.scale.set(0.45, 1.25, 0.72);
          ear.position.set(ex, 0.232, -0.005);
          headGroup.add(ear);
        });

        const hairCap = new THREE.Mesh(SHARED_GEOS.hairCap, hairMat);
        hairCap.rotation.x=-.44;
        hairCap.scale.set(0.88, 1.08, 0.98);
        hairCap.position.set(0, 0.246, -0.012);
        headGroup.add(hairCap);

        if (info.hairStyle === 1) {
          for (let h = -1; h <= 1; h++) {
            const tuft = new THREE.Mesh(SHARED_GEOS.tuft, hairMat);
            tuft.scale.set(0.82, 0.58, 1.42);
            tuft.position.set(h * 0.036, 0.365 - Math.abs(h) * 0.014, 0.03);
            headGroup.add(tuft);
          }
        } else if (info.hairStyle === 2) {
          const backBun = new THREE.Mesh(SHARED_GEOS.bun, hairMat);
          backBun.scale.set(0.95, 0.85, 1.15);
          backBun.position.set(0, 0.255, -0.128);
          headGroup.add(backBun);
          const band = new THREE.Mesh(SHARED_GEOS.band, sockBandMat);
          band.rotation.x = Math.PI / 2 - 0.18;
          band.position.set(0, 0.295, 0.0);
          headGroup.add(band);
        }

        const makeArm = (sideSign) => {
          const shoulderPivot = new THREE.Group();
          shoulderPivot.position.set(sideSign * 0.275, 0.55, 0);
          shoulderPivot.add(new THREE.Mesh(SHARED_GEOS.deltoid, sleeveMat));

          const sleeve = new THREE.Mesh(SHARED_GEOS.sleeve, sleeveMat);
          sleeve.position.y = -0.10;
          sleeve.castShadow = true;
          shoulderPivot.add(sleeve);

          const cuff = new THREE.Mesh(SHARED_GEOS.cuff, sockBandMat);
          cuff.rotation.x = Math.PI / 2;
          cuff.position.y = -0.195;
          shoulderPivot.add(cuff);

          const upperArm = new THREE.Mesh(SHARED_GEOS.armUpper, info.isGK ? sleeveMat : skinMat);
          upperArm.castShadow = true;
          shoulderPivot.add(upperArm);

          const elbowPivot = new THREE.Group();
          elbowPivot.position.set(0, -0.34, 0);
          shoulderPivot.add(elbowPivot);

          elbowPivot.add(new THREE.Mesh(SHARED_GEOS.elbow, info.isGK ? sleeveMat : skinMat));

          const forearm = new THREE.Mesh(SHARED_GEOS.forearm, info.isGK ? sleeveMat : skinMat);
          forearm.castShadow = true;
          elbowPivot.add(forearm);

          if (info.isGK || info.ovr >= 88) {
            const wrist = new THREE.Mesh(SHARED_GEOS.wrist, sockBandMat);
            wrist.position.y = -0.27;
            elbowPivot.add(wrist);
          }

          const hand = new THREE.Mesh(info.isGK ? SHARED_GEOS.glove : SHARED_GEOS.hand, info.isGK ? gloveMat : skinMat);
          hand.scale.set(0.72, 1.35, 0.92);
          hand.position.y = -0.335;
          elbowPivot.add(hand);

          upperBody.add(shoulderPivot);
          return { shoulderPivot, elbowPivot };
        };

        const leftArmRig = makeArm(-1);
        const rightArmRig = makeArm(1);

        const makeLeg = (xOff) => {
          const hipPivot = new THREE.Group();
          hipPivot.position.set(xOff, 1.06, 0);

          const shortsLeg = new THREE.Mesh(SHARED_GEOS.shortsLeg, shortsMat);
          shortsLeg.position.y = -0.14;
          shortsLeg.castShadow = true;
          hipPivot.add(shortsLeg);

          const thigh = new THREE.Mesh(SHARED_GEOS.thigh, skinMat);
          thigh.castShadow = true;
          hipPivot.add(thigh);

          const kneePivot = new THREE.Group();
          kneePivot.position.set(0, -0.50, 0);
          hipPivot.add(kneePivot);

          kneePivot.add(new THREE.Mesh(SHARED_GEOS.knee, skinMat));

          const sockBand = new THREE.Mesh(SHARED_GEOS.sockBand, sockBandMat);
          sockBand.position.y = -0.075;
          kneePivot.add(sockBand);

          const calf = new THREE.Mesh(SHARED_GEOS.calf, sockMat);
          calf.castShadow = true;
          kneePivot.add(calf);

          const bootGroup = new THREE.Group();
          bootGroup.position.set(0, -0.50, 0.04);

          const heel = new THREE.Mesh(SHARED_GEOS.heel, bootMat);
          heel.scale.set(0.88, 0.85, 1.15);
          heel.position.set(0, 0.02, -0.035);
          bootGroup.add(heel);

          const forefoot = new THREE.Mesh(SHARED_GEOS.forefoot, bootMat);
          forefoot.scale.set(0.90, 0.62, 2.05);
          forefoot.position.set(0, 0.0, 0.08);
          bootGroup.add(forefoot);

          const bootAccent = new THREE.Mesh(SHARED_GEOS.bootAccent, sockBandMat);
          bootAccent.position.set(0, 0.012, 0.04);
          bootGroup.add(bootAccent);

          const sole = new THREE.Mesh(SHARED_GEOS.sole, soleMat);
          sole.position.set(0, -0.035, 0.048);
          bootGroup.add(sole);

          [[-0.032, -0.05], [0.032, -0.05], [-0.032, 0.12], [0.032, 0.12]].forEach(([sx, sz]) => {
            const stud = new THREE.Mesh(SHARED_GEOS.stud, studMat);
            stud.position.set(sx, -0.052, sz);
            bootGroup.add(stud);
          });

          kneePivot.add(bootGroup);
          bodyRoot.add(hipPivot);
          return { hipPivot, kneePivot, bootGroup };
        };

        const leftLegRig = makeLeg(-0.125);
        const rightLegRig = makeLeg(0.125);

        // Pelvis pivot is at hip height, separate from the root used for rolls.
        const hips=new THREE.Group();
        hips.position.y=1.06;
        for(const part of [...bodyRoot.children]){part.position.y-=1.06;hips.add(part)}
        bodyRoot.add(hips);
        scene.add(group);
        return {
          group,
          bodyRoot,hips,leftAnkle:leftLegRig.bootGroup,rightAnkle:rightLegRig.bootGroup,
          upperBody,
          headGroup,
          leftLeg: leftLegRig.hipPivot,
          leftKnee: leftLegRig.kneePivot,
          rightLeg: rightLegRig.hipPivot,
          rightKnee: rightLegRig.kneePivot,
          leftArm: leftArmRig.shoulderPivot,
          leftElbow: leftArmRig.elbowPivot,
          rightArm: rightArmRig.shoulderPivot,
          rightElbow: rightArmRig.elbowPivot
        };
      }


return createPlayerMesh;
}