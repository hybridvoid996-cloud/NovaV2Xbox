// Roblox's v1 set-wearing-assets route was removed; v2 accepts asset objects.
// Keep metadata for existing accessories, including their layering and transforms.
export function wearingAssets(ids, equipped) {
  const current = new Map(equipped.map(asset => [Number(asset.id), asset]));
  return ids.map(value => {
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id < 1) throw Error('Enter a valid asset ID.');
    const meta = current.get(id)?.meta;
    return meta == null ? { id } : { id, meta };
  });
}

export function createAvatarWriter(upstream) {
  let csrf = '';
  return async function writeAvatar(ids, equipped) {
    const payload = { assets: wearingAssets(ids, equipped) };
    const send = () => upstream({
      url: 'https://avatar.roblox.com/v2/avatar/set-wearing-assets',
      method: 'POST',
      headers: [['content-type', 'application/json'], ...(csrf ? [['x-csrf-token', csrf]] : [])],
      body: new TextEncoder().encode(JSON.stringify(payload)).buffer,
    });
    let response = await send();
    const header = name => response.headers.find(([key]) => key.toLowerCase() === name)?.[1];
    if (response.status === 403 && !header('rblx-challenge-id') && header('x-csrf-token')) {
      csrf = header('x-csrf-token');
      response = await send();
    }
    if (header('rblx-challenge-id')) throw Error('Roblox requires verification before changing your avatar. Reconnect Roblox to continue.');
    let result;
    try { result = JSON.parse(new TextDecoder().decode(response.body)); } catch {}
    if (response.status === 401) throw Error('Your Roblox session expired. Reconnect Roblox and try again.');
    if (response.status === 429) throw Error('Roblox is receiving too many changes. Wait a moment and try again.');
    if (response.status >= 400) {
      const detail = result?.errors?.[0]?.message;
      throw Error('Roblox could not update your avatar (HTTP ' + response.status + ').' + (detail ? ' ' + detail.slice(0, 240) : ' Please try again.'));
    }
    const invalid = result?.invalidAssets || result?.validation?.invalidAssets || [];
    if (result?.success === false || invalid.length) {
      const names = invalid.map(asset => asset.name || 'Item ' + asset.id).join(', ');
      throw Error(names ? 'Roblox could not wear: ' + names + '.' : 'Roblox did not apply the item. Check that it is wearable and available on your account.');
    }
    return result;
  };
}
