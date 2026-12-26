import { Sounds } from "tonette";
import { Header } from "./components/Header";
import { Contact, Dollars, Gaps, Hero, Investing, Me, Payment, Polygon, Rail, Start, Talks } from "./components/sections";

export function App() {
  return (
    <>
      <Header />
      <main><Hero /><Me /><Start /><Payment /><Dollars /><Polygon /><Investing /><Gaps /><Talks /></main>
      <Rail />
      <Contact />
      <Sounds />
    </>
  );
}
