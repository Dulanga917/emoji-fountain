export function startFountain(THREE, CANNON) {
  // ----- Three.js setup -----
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, 15, 25);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  // ----- Gradient background -----
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = window.innerWidth;
  bgCanvas.height = window.innerHeight;
  const bgTexture = new THREE.CanvasTexture(bgCanvas);
  scene.background = bgTexture;
  const bgCtx = bgCanvas.getContext('2d');

  function updateBackground() {
    const time = Date.now() * 0.0002;
    const gradient = bgCtx.createLinearGradient(0, 0, 0, bgCanvas.height);
    gradient.addColorStop(0, `hsl(${(time*50)%360}, 70%, 20%)`);
    gradient.addColorStop(1, `hsl(${(time*50+180)%360}, 70%, 30%)`);
    bgCtx.fillStyle = gradient;
    bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);
    bgTexture.needsUpdate = true;
  }

  // ----- Cannon-es physics -----
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });

  const groundBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Plane(),
  });
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(groundBody);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.MeshStandardMaterial({ color: 0x222222 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const directional = new THREE.DirectionalLight(0xffffff, 1);
  directional.position.set(10, 20, 10);
  scene.add(directional);

  // ----- Floating particles -----
  const particleCount = 200;
  const particleGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i*3] = (Math.random()-0.5)*50;
    positions[i*3+1] = Math.random()*20;
    positions[i*3+2] = (Math.random()-0.5)*50;
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({ color: 0xffcc88, size: 0.3, transparent: true });
  const particleSystem = new THREE.Points(particleGeo, particleMat);
  scene.add(particleSystem);

  function animateParticles() {
    const pos = particleGeo.attributes.position.array;
    for (let i = 0; i < particleCount; i++) {
      pos[i*3+1] += Math.sin(Date.now()*0.001 + i)*0.01;
      if(pos[i*3+1] > 20) pos[i*3+1] = 0;
    }
    particleGeo.attributes.position.needsUpdate = true;
  }

  // ----- Emoji fountain -----
  const emojis = ["😀", "😂", "😍", "😎", "🤩", "🥳", "🔥", "💖", "🌈", "🍕"];
  let objects = [];
  const MAX_EMOJIS = 200;

  let mouseDown = false;
  const mouse = new THREE.Vector2();
  const spawnPoint = new THREE.Vector3();

  window.addEventListener("mousedown", () => mouseDown = true);
  window.addEventListener("mouseup", () => mouseDown = false);

  window.addEventListener("mousemove", (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(ground);
    if (intersects.length > 0) {
      spawnPoint.copy(intersects[0].point);
      spawnPoint.y += 0.5;
    }
  });

  function createEmoji() {
    if (objects.length >= MAX_EMOJIS) {
      const obj = objects.shift();
      scene.remove(obj.mesh);
      world.removeBody(obj.body);
    }

    const emoji = emojis[Math.floor(Math.random() * emojis.length)];

    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.font = "40px verdana";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(emoji, 40, 40);
    const texture = new THREE.CanvasTexture(canvas);

    const material = new THREE.MeshStandardMaterial({ map: texture });
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(spawnPoint);
    scene.add(mesh);

    const shape = new CANNON.Box(new CANNON.Vec3(0.5,0.5,0.5));
    const body = new CANNON.Body({ mass: 1, shape, position: new CANNON.Vec3(spawnPoint.x, spawnPoint.y, spawnPoint.z) });

    body.velocity.set((Math.random()-0.5)*6, Math.random()*8+5, (Math.random()-0.5)*6);
    body.angularVelocity.set((Math.random()-0.5)*5, (Math.random()-0.5)*5, (Math.random()-0.5)*5);

    world.addBody(body);
    objects.push({ mesh, body });
  }

  // ----- Animation loop -----
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    world.step(1/60, delta, 3);

    objects.forEach(({ mesh, body }) => {
      mesh.position.copy(body.position);
      mesh.quaternion.copy(body.quaternion);
    });

    if(mouseDown) createEmoji();
    animateParticles();
    updateBackground();

    renderer.render(scene, camera);
  }

  animate();

  // ----- Resize -----
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}
