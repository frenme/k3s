import { Plus, Search, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  Avatar,
  Button,
  Card,
  Divider,
  Dot,
  Icon,
  IconButton,
  Skeleton,
  Spinner,
  Stack,
  Switch,
  Tag,
  Text,
  TextArea,
  TextField,
} from '../ui'
import styles from './Showcase.module.css'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <Text as="h2" variant="overline" tone="secondary" className={styles.sectionTitle}>
        {title}
      </Text>
      <div className={styles.panel}>{children}</div>
    </section>
  )
}

/** The gallery of the design system: add every new component here. */
export function Showcase() {
  const [on, setOn] = useState(true)

  return (
    <main className={styles.page}>
      <Stack gap={8}>
        <Text as="h1" variant="display">
          UI
        </Text>
        <Text tone="secondary">The components of src/ui, built only from tokens.</Text>
      </Stack>

      <Section title="Text">
        <Stack gap={8}>
          <Text variant="title">Title</Text>
          <Text>Body text</Text>
          <Text variant="caption" tone="secondary">
            Caption
          </Text>
          <Text variant="small" tone="tertiary">
            Small
          </Text>
          <Text variant="caption" tone="danger">
            Danger
          </Text>
        </Stack>
      </Section>

      <Section title="Button">
        <Stack gap={12}>
          <Button block>Primary</Button>
          <Button variant="secondary" block>
            Secondary
          </Button>
          <Button variant="danger" block>
            Danger
          </Button>
          <Stack direction="row" gap={8} align="center" wrap>
            <Button size="md" leadingIcon={Plus}>
              Add
            </Button>
            <Button size="sm" variant="plain">
              Plain
            </Button>
            <Button size="md" loading>
              Loading
            </Button>
            <Button size="md" disabled>
              Disabled
            </Button>
          </Stack>
        </Stack>
      </Section>

      <Section title="Icon button">
        <Stack direction="row" gap={8} align="center">
          <IconButton icon={Plus} label="Add" variant="primary" />
          <IconButton icon={Search} label="Search" variant="secondary" />
          <IconButton icon={X} label="Close" variant="plain" />
          <Icon icon={Search} />
        </Stack>
      </Section>

      <Section title="Fields">
        <Stack gap={16}>
          <TextField label="Email" hint="We never share it" placeholder="you@example.com" />
          <TextField label="Name" error="Required" />
          <TextArea label="About" />
          <Stack direction="row" gap={12} align="center" justify="between">
            <Text>Notifications</Text>
            <Switch checked={on} onCheckedChange={setOn} aria-label="Notifications" />
          </Stack>
        </Stack>
      </Section>

      <Section title="Card and badges">
        <Stack gap={12}>
          <Card>
            <Stack direction="row" gap={12} align="center">
              <Avatar name="Ada Lovelace" />
              <Stack>
                <Text weight="semibold">Ada Lovelace</Text>
                <Text variant="caption" tone="secondary">
                  ada@example.com
                </Text>
              </Stack>
              <Tag>Pro</Tag>
              <Dot label="New" tone="accent" />
            </Stack>
          </Card>
          <Divider />
          <Stack direction="row" gap={8} align="center">
            <Spinner label="Loading" />
            <Skeleton width="40%" />
          </Stack>
        </Stack>
      </Section>
    </main>
  )
}
