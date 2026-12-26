<script lang="ts">
  import ConnectionSelector from './ConnectionSelector.svelte';

</script>

<section>
  <h2 class="text-heading-size-sm">Server Settings</h2>
  <p class="text-body-sm mb-2">Crtboardd server used to get available data from your host computer, you must first pair with the client using crtboardctl pair</p>
  <ConnectionSelector />
</section>
