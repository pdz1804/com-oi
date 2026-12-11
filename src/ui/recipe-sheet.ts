import { VERBS } from '../data/recipes.ts';
import type { Dish } from '../data/types.ts';
import { h, sheet } from './dom.ts';
import { goal, minutes } from './format.ts';

/** The full recipe, to read here or to take to a real kitchen. */
export function openRecipe(d: Dish, onClose?: () => void) {
  return sheet(
    'cong-thuc',
    () => [
      h('h2', {}, d.name),
      h(
        'p',
        { class: 'nguon' },
        'Công thức: ',
        h('b', {}, d.chef),
        `, ${d.from}. `,
        h('a', { href: d.source, target: '_blank', rel: 'noopener' }, 'Xem trang gốc'),
      ),
      h('p', {}, `${d.serves}, khoảng ${minutes(d.minutes)}. ${d.note}`),
      h('h3', {}, 'Nguyên liệu'),
      h(
        'ul',
        { class: 'nl' },
        d.ing.map(([a, b]) => h('li', {}, h('span', {}, a), h('b', {}, b))),
      ),
      h('p', { class: 'nho' }, 'mc = muỗng canh (15 ml), mcf = muỗng cà phê (5 ml).'),
      h('h3', {}, 'Cách nấu'),
      h(
        'ol',
        { class: 'buoc' },
        d.steps.map((s) =>
          h(
            'li',
            {},
            h('b', {}, s.label),
            h('p', {}, s.how),
            h('p', { class: 'visao' }, s.why),
            h(
              'p',
              { class: 'nho' },
              `${VERBS[s.verb]}: ${s.checks.map((c) => `${c.what && c.k !== 'act' ? `${c.what} ` : ''}${goal(c)}`).join(' · ')}`,
            ),
          ),
        ),
      ),
      d.hazards.length > 0 &&
        h(
          'div',
          { class: 'canh-bao' },
          h('b', {}, 'An toàn'),
          h(
            'ul',
            {},
            d.hazards.map((x) => h('li', {}, x.msg)),
          ),
        ),
      h(
        'p',
        { class: 'nho' },
        'Số đo theo trang gốc, đã đổi sang gam và ml. Khoảng chấp nhận khi chấm điểm do game đặt.',
      ),
    ],
    onClose,
  );
}
