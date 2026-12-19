<script lang="ts">
  import ConnectionSelector from './ConnectionSelector.svelte';

</script>

<section>
  <h2>Server Settings</h2>
  <p>Crtboardd server used to get available data from your host computer, you must first pair with the client using crtboardctl pair</p>
  <ConnectionSelector />
</section>
