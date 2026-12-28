import Link from 'next/link'
import { Column, Shell } from '@/components/shell'
import { buttonVariants } from '@/components/ui/button'

const NotFound = () => (
  <Shell>
    <Column>
      <h1 className="text-title condensed">This plan isn’t here</h1>
      <p>
        The link may be incomplete, or the plan has expired. Plans are deleted
        30 days after their results open.
      </p>
      <Link className={buttonVariants()} href="/new">
        Start a plan
      </Link>
    </Column>
  </Shell>
)

export default NotFound
