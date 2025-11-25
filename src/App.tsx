import { Summary } from "./components/summary";

function App() {
  return (
    <div className="p-8">
      <h1 className="luminous-title text-5xl leading-tight">
        GitHub Weekly Summary
      </h1>
      <p>Your weekly GitHub activity report</p>
      <Summary />
    </div>
  );
}

export default App;
