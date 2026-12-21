import { propGeometry } from "./props.mjs";
import { flashPoint } from "./magazine.mjs?v=46";

const models = new Map();

// Keep one immutable geometry and texture set for ground, local and remote guns.
export function weaponModel(loader, item) {
  if (!models.has(item.id)) {
    const pending = loader.loadAsync("./gear/" + item.id + ".glb?v=2").then(asset => {
      const shape = propGeometry(asset.scene);
      shape.scale.setScalar(item.size);
      return {shape, tip:flashPoint(shape)};
    }).catch(error => {
      models.delete(item.id);
      throw error;
    });
    models.set(item.id, pending);
  }
  return models.get(item.id);
}
