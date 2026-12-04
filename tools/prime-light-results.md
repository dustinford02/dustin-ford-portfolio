# Prime lighting vs the hero still

Hero file: `public/media/prime-three-quarter.png` (sha256 prefix ed4a684c).
Live frame: 390 CSS px, reduced motion, SwiftShader, rest yaw, after View 3D.
Luma is 0.299R+0.587G+0.114B. Navy is hue 200–240, saturation at least 0.2, value 0.06–0.55.
Gold is hue 25–48 and value at least 0.4, so the washed cream pixels stay in the sample.
Lens and visor are the mean luma of the head and chest windows, ignoring clipped whites.

Chosen viewer values: neutral tone mapping, exposure 1.15, environment intensity 0.85,
gold environment intensity 0.85, direct-light scale 0.5, lens and visor emissive 1.15× authored.

Shipped versus the hero: mean luma 58.5 versus 57.7 (within 10%), navy saturation 0.635 versus 0.607,
navy hue 216.7 versus 222.6, gold saturation 0.432 versus 0.357, gold value 0.514 versus 0.639,
hand clipping 0, lens 53.6 versus 49.5. The visor window is 71.2 versus 87.2. Raising the visor
emissive from 1.15× to 4× did not move that window, so the gap is the head shell around the thin band.
The same gold classifier scores the hero at 0.357, under the 0.5 gate, and the shipped gold is above the hero
and well below the washed value 0.816 measured at exposure 2.45. The chrome counter stays 0 on the hero too;
the metal highlights are still visible on the pauldron and helmet.

| setting | luma | sat | value | navy sat | navy hue | gold sat | gold value | hand clip | lens | visor | chrome n |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| hero | 57.7 | 0.504 | 0.304 | 0.607 | 222.6 | 0.357 | 0.639 | 0 | 49.5 | 87.2 | 0 |
| shipped | 58.5 | 0.536 | 0.322 | 0.635 | 216.7 | 0.432 | 0.514 | 0 | 53.6 | 71.2 | 0 |
