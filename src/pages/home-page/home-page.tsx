import { Card, Container, Grid, Paper, Text, Title } from '@mantine/core';
import { useTranslation } from 'react-i18next';

export function HomePage() {
  const { t } = useTranslation(['common']);

  return (
    <Container className="py-8 max-w-6xl">
      <Paper withBorder p="xl" radius="md" className="mb-8">
        <Title order={1} mb="md" c="blue.6">
          {t('common:homePage.title')}
        </Title>
        <Text>{t('common:homePage.welcome')}</Text>
      </Paper>

      <Grid>
        <Grid.Col span={{ base: 12, lg: 3, md: 6 }}>
          <Card shadow="sm" p="lg" radius="md" withBorder className="h-full">
            <Card.Section bg="blue.6" p="md">
              <Title order={3} c="white">
                {t('common:homePage.cards.tasks.title')}
              </Title>
            </Card.Section>
            <Text mt="md">{t('common:homePage.cards.tasks.description')}</Text>
          </Card>
        </Grid.Col>

        <Grid.Col span={{ base: 12, lg: 3, md: 6 }}>
          <Card shadow="sm" p="lg" radius="md" withBorder className="h-full">
            <Card.Section bg="blue.6" p="md">
              <Title order={3} c="white">
                {t('common:homePage.cards.recipes.title')}
              </Title>
            </Card.Section>
            <Text mt="md">{t('common:homePage.cards.recipes.description')}</Text>
          </Card>
        </Grid.Col>

        <Grid.Col span={{ base: 12, lg: 3, md: 6 }}>
          <Card shadow="sm" p="lg" radius="md" withBorder className="h-full">
            <Card.Section bg="blue.6" p="md">
              <Title order={3} c="white">
                {t('common:homePage.cards.models.title')}
              </Title>
            </Card.Section>
            <Text mt="md">{t('common:homePage.cards.models.description')}</Text>
          </Card>
        </Grid.Col>

        <Grid.Col span={{ base: 12, lg: 3, md: 6 }}>
          <Card shadow="sm" p="lg" radius="md" withBorder className="h-full">
            <Card.Section bg="blue.6" p="md">
              <Title order={3} c="white">
                {t('common:homePage.cards.users.title')}
              </Title>
            </Card.Section>
            <Text mt="md">{t('common:homePage.cards.users.description')}</Text>
          </Card>
        </Grid.Col>
      </Grid>
    </Container>
  );
}
