// /sncinn/login: opens the sign-in this browser used last (owner's the first
// time). The Owner / Manager / Guest switch on it leads to the other two.
// The address's query and # are kept: emailed links carry their token there.
import { Navigate, useLocation } from 'react-router-dom'
import { DOORS, lastDoor } from '../lib/access'

export default function Doors() {
  const { search, hash } = useLocation()
  return <Navigate to={{ pathname: DOORS[lastDoor()].login, search, hash }} replace />
}
