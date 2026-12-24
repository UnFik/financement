const DIRECTIVES = [
  /^\s*eslint-(disable|enable)/,
  /^\s*@ts-expect-error/,
  /^\s*prettier-ignore/,
  /^\*[\s*]*@jest-environment/,
];

module.exports = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      comment: 'Do not write comments in code. Put the explanation in docs or openspec.',
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (!DIRECTIVES.some((directive) => directive.test(comment.value))) {
            context.report({ loc: comment.loc, messageId: 'comment' });
          }
        }
      },
    };
  },
};
