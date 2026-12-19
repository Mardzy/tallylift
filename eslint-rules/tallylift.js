// TallyLift's own lint rules (#66). Each Code rule that ESLint checks gets its own rule id, so a report names the
// rule it breaks (`tallylift/state-in-state-hooks`, not `no-restricted-syntax`) and eslint.config.js can switch one
// off for the files it allows without repeating the others. See the Guard rails table in docs/conventions.md.
//
// Most are ESLint's own no-restricted-syntax under a TallyLift name, configured in eslint.config.js with the
// selectors and messages. `class-name-last` is written here.
import { builtinRules } from 'eslint/use-at-your-own-risk';

const restrictedSyntax = builtinRules.get('no-restricted-syntax');

/** Is this argument the caller's className: `className` or `props.className`? */
function isCallerClassName(node) {
  if (node.type === 'Identifier') {
    return node.name === 'className';
  }
  return node.type === 'MemberExpression' && !node.computed && node.property.name === 'className';
}

/** Rule 1: the caller's className goes last in mergeClasses, so the caller can override the component's classes. */
const classNameLast = {
  meta: {
    type: 'problem',
    schema: [],
    docs: { description: "The caller's className is the last argument of mergeClasses" },
    messages: {
      last: "Pass the caller's className last to mergeClasses, so it overrides the component's own classes (Code rule 1).",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        if (node.callee.type !== 'Identifier' || node.callee.name !== 'mergeClasses') {
          return;
        }
        const args = node.arguments;
        args.slice(0, -1).forEach(arg => {
          if (isCallerClassName(arg)) {
            context.report({ node: arg, messageId: 'last' });
          }
        });
      },
    };
  },
};

export default {
  meta: { name: 'tallylift-rules' },
  rules: {
    'class-name-last': classNameLast,
    'flags-through-hooks': restrictedSyntax,
    'no-nested-map': restrictedSyntax,
    'no-new-store': restrictedSyntax,
    'state-in-state-hooks': restrictedSyntax,
    'storage-in-stores': restrictedSyntax,
  },
};
