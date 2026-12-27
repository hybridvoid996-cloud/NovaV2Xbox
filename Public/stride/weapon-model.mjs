import { propGeometry } from "./props.mjs";
import { homemade, forged } from "./forged.mjs?v=150";
import { flashPoint } from "./magazine.mjs?v=150";

const models = new Map();

// Keep one immutable geometry and texture set for ground, local and remote guns.
export function weaponModel(loader, item) {
  if (!models.has(item.id)) {
    // Nova's own guns come from its workshop, the others from their makers.
    const built = homemade.includes(item.id) ? forged(item.id).then((s) => s.clone())
      : loader.loadAsync("./gear/" + item.id + ".glb?v=2").then(asset => propGeometry(asset.scene));
    const pending = built.then(shape => {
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
