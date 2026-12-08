import { createContext, useContext, type ComponentPropsWithoutRef } from 'react'

const MainLandmark = createContext(false)

/** A route may own its content region or inherit the shared shell's landmark.
 * Nested page components remain ordinary containers, including during SSR. */
export default function MainContent(props: ComponentPropsWithoutRef<'main'>) {
  const inherited = useContext(MainLandmark)
  const Tag = inherited ? 'div' : 'main'
  return <MainLandmark.Provider value={true}><Tag {...props}/></MainLandmark.Provider>
}
