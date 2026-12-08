import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Book } from '@/data/books'
import { useAccount } from '@/lib/accountContext'

export default function HomeBookLink({ book, className }: { book: Book; className: string }) {
  const { user } = useAccount()
  if (!book.accountRequired) return <a className={className} href={book.file}>Read the PDF <ArrowUpRight size={14}/></a>
  return <Link className={className} to={user ? book.file : '/account?returnTo=' + encodeURIComponent(book.file)}>
    {user ? 'Open account resources' : 'Access with a free account'} <ArrowRight size={14}/>
  </Link>
}
