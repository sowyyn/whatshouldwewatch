<script lang="ts">
	// Bewertung 1–10 als 5 Sterne mit halben Sternen.
	// Bedienung: Klick/Tipp auf die linke oder rechte Hälfte eines Sterns, oder Pfeiltasten (role=slider).
	import { t } from '#lib/i18n/index.svelte.ts';

	let {
		value = $bindable(0),
		size = 34,
		readonly = false,
		label
	}: { value?: number; size?: number; readonly?: boolean; label?: string } = $props();

	const uid = $props.id();
	let hover = $state(0);
	const shown = $derived(hover || value);

	function fill(star: number): 'full' | 'half' | 'empty' {
		const v = shown - (star - 1) * 2;
		return v >= 2 ? 'full' : v === 1 ? 'half' : 'empty';
	}

	function pick(star: number, event: PointerEvent | MouseEvent) {
		if (readonly) return;
		const target = event.currentTarget as HTMLElement;
		const rect = target.getBoundingClientRect();
		const half = event.clientX - rect.left < rect.width / 2;
		return (star - 1) * 2 + (half ? 1 : 2);
	}

	function onKey(event: KeyboardEvent) {
		if (readonly) return;
		const steps: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
		if (event.key in steps) {
			event.preventDefault();
			value = Math.min(10, Math.max(1, (value || 0) + steps[event.key]));
		} else if (event.key === 'Home') {
			event.preventDefault();
			value = 1;
		} else if (event.key === 'End') {
			event.preventDefault();
			value = 10;
		}
	}

	const path = 'm12 2.8 2.8 5.7 6.3.9-4.6 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2-4.6-4.4 6.3-.9z';
</script>

{#if readonly}
	<div class="stars readonly" role="img" aria-label={t('rating.aria', { n: value })}>
		{@render starsRow()}
	</div>
{:else}
	<div
		class="stars"
		role="slider"
		tabindex="0"
		aria-label={label ?? t('rating.label')}
		aria-valuemin={1}
		aria-valuemax={10}
		aria-valuenow={value || undefined}
		aria-valuetext={value ? t('rating.aria', { n: value }) : t('rating.none')}
		onkeydown={onKey}
		onpointerleave={() => (hover = 0)}
	>
		{@render starsRow()}
	</div>
{/if}

{#snippet starsRow()}
	{#each [1, 2, 3, 4, 5] as star (star)}
		<span
			class="star"
			style:width="{size}px"
			style:height="{size}px"
			onpointermove={(e) => !readonly && (hover = pick(star, e) ?? 0)}
			onclick={(e) => {
				const v = pick(star, e);
				if (v) value = v;
			}}
			role="presentation"
		>
			<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
				<defs>
					<clipPath id="half-{uid}-{star}"><rect width="12" height="24" /></clipPath>
				</defs>
				<path d={path} class="outline" />
				{#if fill(star) === 'full'}
					<path d={path} class="filled" />
				{:else if fill(star) === 'half'}
					<path d={path} class="filled" clip-path="url(#half-{uid}-{star})" />
				{/if}
			</svg>
		</span>
	{/each}
{/snippet}

<style>
	.stars {
		display: inline-flex;
		gap: 2px;
		border-radius: var(--radius-focus);
		touch-action: manipulation;
	}
	.star {
		display: grid;
		place-items: center;
		cursor: pointer;
	}
	.readonly .star {
		cursor: default;
	}
	.outline {
		fill: none;
		stroke: var(--faint);
		stroke-width: 1.4;
		stroke-linejoin: round;
	}
	.filled {
		fill: var(--amber);
		stroke: var(--amber);
		stroke-width: 1.4;
		stroke-linejoin: round;
	}
</style>
