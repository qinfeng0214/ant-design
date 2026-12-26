import { cloneElement, forwardRef, isValidElement, useRef } from 'react';
import type { ComponentRef, ForwardRefExoticComponent, HTMLAttributes, MouseEvent, RefAttributes } from 'react';
import { Rate, Tooltip, type RateProps } from 'antd';

type Star = HTMLAttributes<HTMLDivElement>;
type Point = { target: HTMLElement; x: number; time: number };

/** Keep subpixel pointer coordinates when Chromium rounds a compatibility mouse event. */
export const LiquidGlassRate: ForwardRefExoticComponent<
  RateProps & RefAttributes<ComponentRef<typeof Rate>>
> = forwardRef<ComponentRef<typeof Rate>, RateProps>(
  function LiquidGlassRate({ allowHalf, characterRender, tooltips, ...props }, ref) {
    const point = useRef<Point | null>(null);
    const renderStar: NonNullable<RateProps['characterRender']> = (origin, star) => {
      let node = origin;
      if (isValidElement<HTMLAttributes<HTMLLIElement>>(origin) && !star.disabled) {
        const hit = origin.props.children;
        if (isValidElement<Star>(hit) && hit.props.role === 'radio') {
          const remember: Star['onPointerMove'] = (event) => {
            point.current = {
              target: event.currentTarget,
              x: event.clientX,
              time: event.timeStamp,
            };
          };
          const precise = (event: MouseEvent<HTMLDivElement>) => {
            const li = event.currentTarget.parentElement;
            const sample = point.current;
            if (!li || sample?.target !== event.currentTarget ||
              Math.abs(sample.time - event.timeStamp) > 500 ||
              Math.abs(sample.x - event.clientX) > 1) return event;

            const rect = li.getBoundingClientRect();
            const offset = sample.x - (rect.left + rect.width / 2);
            // Hit testing and layout may differ by one 1/64 CSS pixel unit.
            const delta = Math.abs(offset) <= 1 / 64 ? 0 : offset;
            // rc-rate only compares against the midpoint. Keep the decision
            // away from the floating point boundary, including in RTL.
            const side = Math.sign(delta);
            const pageX = rect.left + li.clientWidth / 2 + side + (li.ownerDocument.defaultView?.scrollX ?? 0);
            // Only the RC star callback consumes this coordinate. Keep the DOM event intact.
            return { ...event, pageX };
          };
          node = cloneElement(origin, {}, cloneElement(hit, {
            onPointerDown: remember,
            onPointerMove: remember,
            onPointerUp: remember,
            onPointerCancel: () => { point.current = null; },
            onBlur: (event) => {
              point.current = null;
              hit.props.onBlur?.(event);
            },
            onMouseMove: (event) => hit.props.onMouseMove?.(precise(event)),
            onClick: (event) => {
              hit.props.onClick?.(event.detail ? precise(event) : event);
              point.current = null;
            },
          }));
        }
      }
      if (characterRender) return characterRender(node, star);
      if (!tooltips) return node;
      const tip = tooltips[star.index ?? 0];
      if (typeof tip === 'string') {
        return (
          <Tooltip title={tip} classNames={{ root: 'lg-rating-tip' }}>
            {node}
          </Tooltip>
        );
      }
      return <Tooltip {...tip}>{node}</Tooltip>;
    };
    if (!allowHalf) {
      return <Rate {...props} ref={ref} tooltips={tooltips} {...(characterRender ? { characterRender } : {})} />;
    }
    return (
      <Rate
        {...props}
        ref={ref}
        allowHalf={allowHalf}
        tooltips={tooltips}
        characterRender={renderStar}
      />
    );
  },
);
