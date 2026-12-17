// expect: react(no-danger) x1
export const Danger = () => <div dangerouslySetInnerHTML={{ __html: "x" }} />;
