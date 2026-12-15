import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadTamil} from '@remotion/google-fonts/NotoSansTamil';
import {fitText} from '@remotion/layout-utils';
import {Grade} from './components/Grade';
import type {Timeline} from './types';

const inter = loadInter('normal', {weights: ['800', '900'], subsets: ['latin']});
const tamil = loadTamil('normal', {weights: ['700', '800'], subsets: ['tamil']});

// Shorts cover (shorts-publish-kit, seo-playbook "Thumbnail design"). It is seen as a ~150 px-wide 2:3 card on the
// shelf, search, channel tab and subscriptions (never in the swipe feed), on YouTube's near-black UI, so:
// - a BRIGHT, enlarged subject (dark-on-dark vanishes), a light top scrim only where the text sits;
// - 2-4 words in heavy type with a black stroke; the *accent* word sits on a solid plate in the hook-title colour,
//   so the cover and the video's frame-0 hook title read as one promise;
// - a small channel badge that never competes with the subject.
// Safe area: the 2:3 card crops ~7.8% top and bottom, so the text starts at 12% and the badge sits above the bottom 20%.
// Rendered with --scale=2 → 2160x3840 (YouTube's recommended Shorts thumbnail size).
export type ThumbProps = {
	lang: 'en' | 'ta';
	image: string; // path inside --public-dir (project dir)
	text: string; // e.g. "Your clock is|*LYING*"
	channel: string;
	accent: string; // plate colour of the accent word (default: the hook-title yellow)
	grade: Timeline['grade'];
	zoom?: number; // publish.json thumb_zoom: enlarge the subject (1.0-1.6)
	focusY?: number; // publish.json thumb_focus_y: 0-100, vertical point the zoom keeps in place (subject centre)
	badge?: boolean;
};

export const thumbDefaults: ThumbProps = {
	lang: 'en',
	image: '',
	text: 'Thumbnail|*TEXT*',
	channel: 'How is this',
	accent: '#FFD43B',
	grade: {tint: '#00B4C8', tint_opacity: 0.1, vignette: 0.45, contrast: 1.08, saturate: 1.12, brightness: 1.02},
	zoom: 1.12,
	focusY: 55,
	badge: true,
};

const W = 1080;
const MAX_W = W * 0.88;
const PLATE_PAD = 0.16; // horizontal plate padding, in em

export const Thumbnail: React.FC<ThumbProps> = ({lang, image, text, channel, accent, grade, zoom = 1.12, focusY = 55, badge = true}) => {
	const font = lang === 'ta' ? `${tamil.fontFamily}, ${inter.fontFamily}` : inter.fontFamily;
	const weight = lang === 'ta' ? '800' : '900';
	const lines = text.split('|').map((l) => l.trim()).filter(Boolean);
	const maxSize = lang === 'ta' ? 160 : 200;
	const sizes = lines.map((l) => {
		const plain = l.replace(/\*/g, '');
		const plates = (l.match(/\*[^*]+\*/g) || []).length;
		const fit = fitText({text: plain, withinWidth: MAX_W, fontFamily: font, fontWeight: weight});
		// leave room for the plate padding on accented lines
		return Math.min(maxSize, Math.floor(fit.fontSize / (1 + plates * PLATE_PAD * 2 * (fit.fontSize / MAX_W))));
	});
	const stroke = lang === 'ta' ? 9 : 11;

	return (
		<AbsoluteFill style={{backgroundColor: '#0b2a33'}}>
			<AbsoluteFill
				style={{
					filter: `contrast(${grade.contrast + 0.08}) saturate(${grade.saturate + 0.18}) brightness(${Math.max(grade.brightness, 1) + 0.14})`,
				}}
			>
				{image ? (
					<Img
						src={staticFile(image)}
						style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`, transformOrigin: `50% ${focusY}%`}}
					/>
				) : null}
			</AbsoluteFill>
			{/* the thumbnail gets a lighter vignette than the video: the edge must not melt into the dark UI */}
			<Grade grade={{...grade, vignette: Math.min(grade.vignette, 0.25), grain: 0}} />
			{/* subject pop: soft light behind the centre of the frame */}
			<AbsoluteFill
				style={{background: `radial-gradient(ellipse 60% 38% at 50% ${focusY}%, rgba(255,255,255,0.16), rgba(255,255,255,0) 70%)`, mixBlendMode: 'screen'}}
			/>
			{/* light scrim only behind the headline */}
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.32) 26%, rgba(0,0,0,0) 44%)'}} />

			<div
				style={{
					position: 'absolute',
					top: 1920 * 0.12,
					left: 0,
					right: 0,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					gap: 14,
				}}
			>
				{lines.map((l, i) => (
					<div
						key={i}
						style={{
							fontFamily: font,
							fontWeight: weight,
							fontSize: sizes[i],
							lineHeight: lang === 'ta' ? 1.3 : 1.04,
							letterSpacing: lang === 'ta' ? 0 : -2,
							textAlign: 'center',
							color: '#FFFFFF',
							whiteSpace: 'nowrap',
						}}
					>
						{l.split(/(\*[^*]+\*)/).map((part, j) =>
							part.startsWith('*') ? (
								<span
									key={j}
									style={{
										display: 'inline-block',
										color: '#0B0B0B',
										background: accent,
										padding: `0.02em ${PLATE_PAD}em ${lang === 'ta' ? '0.08em' : '0.04em'}`,
										borderRadius: '0.12em',
										transform: 'rotate(-2deg)',
										boxShadow: '0 12px 30px rgba(0,0,0,0.55)',
										margin: '0.04em 0',
									}}
								>
									{part.slice(1, -1)}
								</span>
							) : part ? (
								<span
									key={j}
									style={{WebkitTextStroke: `${stroke}px #000`, paintOrder: 'stroke fill', textShadow: '0 10px 28px rgba(0,0,0,0.8)'}}
								>
									{part}
								</span>
							) : null,
						)}
					</div>
				))}
			</div>

			{badge ? (
				<div style={{position: 'absolute', bottom: 1920 * 0.215, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
					<div
						style={{
							display: 'flex',
							alignItems: 'center',
							gap: 12,
							padding: '10px 24px 10px 14px',
							borderRadius: 999,
							background: 'rgba(0, 0, 0, 0.62)',
							border: '2px solid rgba(255,255,255,0.55)',
						}}
					>
						<div
							style={{
								width: 36,
								height: 36,
								borderRadius: 999,
								background: accent,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								fontFamily: inter.fontFamily,
								fontWeight: '900',
								fontSize: 26,
								color: '#0B0B0B',
							}}
						>
							?
						</div>
						<div style={{fontFamily: `${inter.fontFamily}, ${tamil.fontFamily}`, fontWeight: '800', fontSize: 32, color: '#fff', letterSpacing: 0.3}}>{channel}</div>
					</div>
				</div>
			) : null}
		</AbsoluteFill>
	);
};
