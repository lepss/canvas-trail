import type { Sketch, SketchSettings } from "ssam";
import { ssam } from "ssam";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import Stats from "three/examples/jsm/libs/stats.module.js";
import {
  distance,
  Fn,
  positionLocal,
  positionWorld,
  texture,
  uniform,
  uv,
  vec4,
} from "three/tsl";
import {
  Color,
  Mesh,
  MeshStandardNodeMaterial,
  NodeMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGPURenderer,
} from "three/webgpu";

const sketch: Sketch<"webgpu"> = async ({
  wrap,
  canvas,
  width,
  height,
  pixelRatio,
}) => {
  if (import.meta.hot) {
    import.meta.hot.dispose(() => wrap.dispose());
    import.meta.hot.accept(() => wrap.hotReload());
  }

  const renderer = new WebGPURenderer({ canvas, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(new Color(0xffffff), 1);
  await renderer.init();

  const raycaster = new THREE.Raycaster();

  const camera = new PerspectiveCamera(50, width / height, 0.1, 1000);
  camera.position.set(0, 0, 3);
  camera.lookAt(0, 0, 0);

  const controls = new OrbitControls(camera, renderer.domElement);

  const stats = new Stats();
  document.body.appendChild(stats.dom);

  const scene = new Scene();

  // START OF THE CODE
  // ==========================================================================
  //Create a lighting
  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(0, 0, 1);
  scene.add(directionalLight);

  //Add an ambient light
  const ambientLight = new THREE.AmbientLight(0xffffff, 1);
  scene.add(ambientLight);

  //Create a plane
  const planeGeometry = new PlaneGeometry(2, 2, 1);
  const dummyMaterial = new NodeMaterial();
  const planeMaterial = new MeshStandardNodeMaterial();
  const dummy = new Mesh(new THREE.PlaneGeometry(4, 4, 1), dummyMaterial);
  const plane = new Mesh(planeGeometry, planeMaterial);
  plane.position.set(0, 0, 0.1);

  //Load texture
  const textureLoader = new THREE.TextureLoader();
  const colorMap = textureLoader.load("./gameboy_diffuse-medium.jpg");
  console.log(colorMap);
  planeMaterial.colorNode = texture(colorMap, uv().mul(0.25));

  //Mouse postion
  const mouse = new THREE.Vector3();
  const uMouse = uniform(mouse, "vec3");

  document.addEventListener("mousemove", (event) => {
    let mouseX = (event.clientX / window.innerWidth) * 2 - 1;
    let mouseY = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);
    const intersect = raycaster.intersectObjects([dummy]);

    if (intersect.length > 0) {
      // console.log(intersect[0].point);
      uMouse.value.copy(intersect[0].point);
    }
  });

  // Plane material TSL
  dummyMaterial.positionNode = Fn(() => {
    const pos = positionLocal;

    return pos;
  })();
  dummyMaterial.colorNode = Fn(() => {
    const dist = distance(positionWorld, uMouse);
    return vec4(dist, 0, 0, 1);
  })();

  scene.add(plane, dummy);
  // ==========================================================================

  wrap.render = ({ playhead }) => {
    controls.update();
    stats.update();
    renderer.render(scene, camera);
  };

  wrap.resize = ({ width, height }) => {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  };

  wrap.unload = () => {
    renderer.dispose();
  };
};

const settings: SketchSettings = {
  mode: "webgpu",
  // dimensions: [800, 800],
  pixelRatio: window.devicePixelRatio,
  animate: true,
  duration: 6_000,
  playFps: 60,
  exportFps: 60,
  framesFormat: ["mp4"],
};

ssam(sketch, settings);
