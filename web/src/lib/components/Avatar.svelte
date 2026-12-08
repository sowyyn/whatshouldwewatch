<script lang="ts">
	// Farbiges Kürzel aus den Initialen (Spec 3.1). Farbe bleibt pro Person gleich.
	let { name, id, size = 36 }: { name: string; id: string; size?: number } = $props();

	// gedämpfte Töne, die auf Samt gut lesbar sind (dunkle Schrift)
	const colors = ['#F0A64A', '#D98BA0', '#9BC3B0', '#A9B7E0', '#E3C27A', '#C9A6E4', '#8FC8D6', '#E79A7C'];

	const initials = $derived(
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((p) => p[0]?.toUpperCase())
			.join('') || '?'
	);
	const color = $derived(colors[[...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % colors.length]);
</script>

<span class="avatar" style:--c={color} style:--s="{size}px" aria-hidden="true">{initials}</span>

<style>
	.avatar {
		width: var(--s);
		height: var(--s);
		flex: none;
		border-radius: 50%;
		display: inline-grid;
		place-items: center;
		background: var(--c);
		color: #1d0f12;
		font: 700 calc(var(--s) * 0.36) / 1 var(--font-ui);
		box-shadow: 0 0 0 2px var(--velvet);
	}
</style>
