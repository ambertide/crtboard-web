<script lang="ts">
  import Button from '#lib/components/Button.svelte';
  import Panel from '#lib/components/Panel.svelte';
  import { ServiceLocator } from '#lib/classes/ServiceLocator.svelte.ts';
  import { browser } from '$app/env';
  let locator = $derived(new ServiceLocator());
  // Hostname of the server.
  let [hostname, b64PuK] = $derived.by(() => {
    if (!browser) {
      return ['', ''];
    }
    const params = new URLSearchParams(window.location.search);
    const hostname = params.get('hostname') ?? '';
    const b64PuK = params.get('puk') ?? '';
    return [hostname, b64PuK];
  });
  let onClick = $derived(async () => {
    await locator.service('server').pair(hostname, b64PuK);
    await locator.service('server').getAvailable();
    window.location.assign('/');
  });
</script>

<Panel class="gap-2 w-full max-w-lg">
    <h1>Pair with server?</h1>
    <p>A crtboardd instance is attempting to pair with this website, from host {hostname}, if you allow this connection, a secure  connection will be established between crt.amberti.de and the server, and the server will be available for future connections.</p>
    <p>Allowing this will also store a private key on your browser’s storage, allowing you to safely authenticate the server on a future connection.</p>
    <p>If you believe this to be erroneous and somehow a spoof, close this window.</p>
    <Button onclick={onClick}>Pair</Button>
</Panel>
