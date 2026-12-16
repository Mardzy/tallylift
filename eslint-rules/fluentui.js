// Two of Fluent UI's own lint rules, from @fluentui/eslint-plugin in microsoft/fluentui
// (packages/eslint-plugin/src/rules). That plugin is private to the Fluent monorepo, and the copy on npm is from
// 2025 and built for ESLint 8, so the rules are copied here. MIT License, Copyright (c) Microsoft Corporation.
//
// Changes from Fluent's copy:
// - ban-context-export checks every file it is given, not only a package's src/index.ts: an app has no public
//   entry point, so any exported context object is one that a consumer could reach around its provider.
// - The `exclude` option of ban-context-export is dropped; scope the rule with `files` in eslint.config.js.
import { AST_NODE_TYPES, ESLintUtils } from '@typescript-eslint/utils';

const createRule = ESLintUtils.RuleCreator(
  name => `https://github.com/microsoft/fluentui/blob/master/packages/eslint-plugin/README.md#${name}`,
);

const banContextExport = createRule({
  name: 'ban-context-export',
  defaultOptions: [],
  meta: {
    schema: [],
    type: 'problem',
    docs: { description: 'Ban export of React context or context selector objects' },
    messages: {
      nativeContext:
        '{{exportName}} should not be exported directly. Export a Provider component and a use*Context hook instead.',
      contextSelector:
        '{{exportName}} should not be exported directly. Export a Provider component and a use*Context hook instead.',
    },
  },
  create(context) {
    function checkContextType(node, exportName) {
      const { esTreeNodeToTSNodeMap, program } = ESLintUtils.getParserServices(context);
      const tsNode = esTreeNodeToTSNodeMap.get(node);
      const type = tsNode && program.getTypeChecker().getTypeAtLocation(tsNode);
      if (!type) return;

      // `symbol` is set for an interface (React's `Context`), `aliasSymbol` for a type alias (context-selector's).
      function reportViolation(typeProperty, messageId, fileNameCheck) {
        const typeSymbol = type[typeProperty];
        if (typeSymbol?.name === 'Context' && typeSymbol.declarations?.length) {
          const fileName = typeSymbol.declarations[0].parent.getSourceFile().fileName;
          if (fileNameCheck(fileName)) context.report({ node, messageId, data: { exportName } });
        }
      }

      reportViolation('aliasSymbol', 'contextSelector', fileName => fileName.includes('react-context-selector'));
      reportViolation('symbol', 'nativeContext', fileName => /\/node_modules\/@types\/react\//.test(fileName));
    }

    return {
      ExportNamedDeclaration(exportNamedDeclaration) {
        if (exportNamedDeclaration.declaration?.type === AST_NODE_TYPES.VariableDeclaration) {
          for (const declaration of exportNamedDeclaration.declaration.declarations) {
            checkContextType(
              declaration,
              declaration.id.type === AST_NODE_TYPES.Identifier ? declaration.id.name : 'unknown',
            );
          }
        }
      },
      ExportSpecifier(exportSpecifier) {
        const name =
          exportSpecifier.exported.type === AST_NODE_TYPES.Identifier
            ? exportSpecifier.exported.name
            : exportSpecifier.exported.value;
        if (name.includes('Context')) checkContextType(exportSpecifier, name);
      },
    };
  },
});

const noContextDefaultValue = createRule({
  name: 'no-context-default-value',
  meta: {
    type: 'problem',
    docs: { description: 'Restricts usage of default values on React context creation' },
    messages: {
      invalidDefaultValue:
        'Invalid default value for context declaration, default value should be undefined. Use createContext(undefined) and handle missing context in the consumer hook.',
    },
    schema: [{ type: 'object', properties: { imports: { type: 'array', minItems: 1 } } }],
  },
  defaultOptions: [],
  create(context) {
    const { imports } = context.options[0];
    const createContextIdentifiers = [];
    const createContextParentIdentifiers = [];

    function isCalleeCreateContext(callee) {
      if (
        callee.type === AST_NODE_TYPES.MemberExpression &&
        callee.object.type === AST_NODE_TYPES.Identifier &&
        createContextParentIdentifiers.includes(callee.object.name) &&
        callee.property.type === AST_NODE_TYPES.Identifier &&
        callee.property.name === 'createContext'
      ) {
        return true;
      }
      return callee.type === AST_NODE_TYPES.Identifier && createContextIdentifiers.includes(callee.name);
    }

    return {
      ImportDeclaration(importDeclaration) {
        if (typeof importDeclaration.source.value !== 'string' || !imports.includes(importDeclaration.source.value))
          return;
        for (const specifier of importDeclaration.specifiers) {
          if (
            specifier.type === AST_NODE_TYPES.ImportNamespaceSpecifier ||
            specifier.type === AST_NODE_TYPES.ImportDefaultSpecifier
          ) {
            createContextParentIdentifiers.push(specifier.local.name);
          } else if (
            specifier.type === AST_NODE_TYPES.ImportSpecifier &&
            specifier.imported.type === AST_NODE_TYPES.Identifier &&
            specifier.imported.name === 'createContext'
          ) {
            createContextIdentifiers.push(specifier.local.name);
          }
        }
      },
      CallExpression(callExpression) {
        const firstArgument = callExpression.arguments[0];
        const isUndefined = firstArgument?.type === AST_NODE_TYPES.Identifier && firstArgument.name === 'undefined';
        if (isCalleeCreateContext(callExpression.callee) && firstArgument && !isUndefined) {
          context.report({ node: firstArgument, messageId: 'invalidDefaultValue' });
        }
      },
    };
  },
});

export default {
  meta: { name: 'fluentui-rules' },
  rules: {
    'ban-context-export': banContextExport,
    'no-context-default-value': noContextDefaultValue,
  },
};
