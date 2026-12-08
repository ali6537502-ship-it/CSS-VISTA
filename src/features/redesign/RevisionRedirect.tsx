import { Navigate, useLocation } from 'react-router'
/** Keep incoming query/fragment links while consolidating the library. */
export default function RevisionRedirect(){
  const { search, hash } = useLocation()
  return <Navigate replace to={'/account/revision'+search+hash}/>
}
